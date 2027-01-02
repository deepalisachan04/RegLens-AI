"""Optional, loopback-only PDF reader. No content logging or storage."""
from pathlib import Path
from io import BytesIO
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pypdf import PdfReader
import uvicorn
import json
import subprocess
import asyncio
from starlette.concurrency import run_in_threadpool
from review import review
from os import getenv

def read_scan(data, number):
    # Rasterise one page in memory. Never pass filenames or document text to a shell.
    image = subprocess.run(['pdftoppm','-f',str(number),'-l',str(number),
        '-singlefile','-scale-to','2200','-gray','-'],input=data,
        capture_output=True,check=True,timeout=12).stdout
    raw = subprocess.run(['tesseract','stdin','stdout','-l','eng','--psm','6'],
        input=image,capture_output=True,check=True,timeout=20).stdout
    return raw.decode('utf8').strip()


extract_lock = asyncio.Lock()
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=['127.0.0.1','localhost'])

@app.get('/')
def home():
    return FileResponse(Path(__file__).with_name('RegLens-v0.7.html'))

@app.post('/extract')
async def extract(request: Request):
    if request.headers.get('origin') != str(request.base_url).rstrip('/') or request.headers.get('content-type') != 'application/pdf':
        raise HTTPException(403)
    data = bytearray()
    async for chunk in request.stream():
        data.extend(chunk)
        if len(data)>3000000:
            raise HTTPException(413, 'PDF exceeds 3 MB.')
    if extract_lock.locked():
        raise HTTPException(409, 'Finish the current import first.')
    async with extract_lock:
        return await run_in_threadpool(parse_pdf,bytes(data))


def parse_pdf(data):
    try:
        if not data.startswith(b'%PDF-'):
            raise ValueError()
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted or not 1 <= len(reader.pages) <= 30:
            raise ValueError()
        pages = [p.extract_text() or '' for p in reader.pages]
        scans = [n for n,t in enumerate(pages,1) if not t.strip()]
        if len(scans)>8:
            raise HTTPException(422,'Split this document into groups of at most eight scanned pages.')
        for n in scans:
            pages[n-1] = read_scan(data,n)
        if any(not s.strip() for s in pages) or sum(map(len,pages))>100000:
            raise ValueError()
        return {'pages': pages, 'ocrPages': scans}
    except HTTPException:
        raise
    except FileNotFoundError:
        raise HTTPException(503,'Scan support requires Poppler and Tesseract with English data on PATH.') from None
    except subprocess.SubprocessError:
        raise HTTPException(422,'Could not process scan. Try a clearer, shorter file.') from None
    except Exception:
        raise HTTPException(422, 'Use an readable, unlocked PDF with 1–30 readable pages and ≤100,000 characters, or paste the text.') from None


async def payload(request):
    if request.headers.get('origin',str(request.base_url).rstrip('/')) != str(request.base_url).rstrip('/') or request.headers.get('content-type') != 'application/json':
        raise HTTPException(403)
    buf = bytearray()
    async for chunk in request.stream():
        buf.extend(chunk)
        if len(buf)>600000:
            raise HTTPException(413)
    try:
        body = json.loads(buf)
        pages,scope=body['pages'],body['scope']
        if (scope not in ['nbfc','notice'] or not isinstance(pages,list) or
            not 1<=len(pages)<=30 or not all(isinstance(p,str) for p in pages) or
            sum(map(len,pages))>100000 or not any(p.strip() for p in pages)):
            raise ValueError()
        return {'pages':pages,'scope':scope}
    except (ValueError,TypeError,KeyError,RecursionError):
        raise HTTPException(422,'Provide a scope and 1 to 30 readable text pages.') from None

def screen(data):
    try:
        result=subprocess.run(['node',str(Path(__file__).with_name('audit.js'))],
            input=json.dumps(data).encode(),capture_output=True,timeout=12,check=True)
        return json.loads(result.stdout)
    except FileNotFoundError:
        raise HTTPException(503,'Node.js is required for the local audit API.') from None
    except subprocess.SubprocessError:
        raise HTTPException(422,'Screening failed. Check document length and encoding.') from None

@app.post('/v1/audits')
async def audit_api(request: Request):
    return await run_in_threadpool(screen,await payload(request))

review_lock=asyncio.Lock()

@app.post('/v1/review')
async def second_pass(request: Request):
    model=getenv('REGLENS_LOCAL_MODEL','').strip()
    path=getenv('REGLENS_GGUF','').strip()
    if not path and (not model or 'cloud' in model.lower()):
        raise HTTPException(503,'Start the server with REGLENS_LOCAL_MODEL set to an installed offline Ollama model.')
    if review_lock.locked():
        raise HTTPException(409,'A local review is already running.')
    data=await payload(request)
    async with review_lock:
        report=await run_in_threadpool(screen,data)
        try:
            if path:
                from local_model import generate, load
                await run_in_threadpool(load,path)
                answer=await run_in_threadpool(review,report,path,generate)
                answer['model']=Path(path).name
                return answer
            return await run_in_threadpool(review,report,model)
        except (ImportError,ValueError,RuntimeError):
            raise HTTPException(503,'Check the GGUF file and llama-cpp-python installation.') from None
        except OSError:
            raise HTTPException(503,'Check the local Ollama service and model.') from None

if __name__=='__main__':
    uvicorn.run(app,host='127.0.0.1',port=8133,access_log=False)
