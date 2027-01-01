FROM python:3.12-slim
WORKDIR /srv
COPY docs/ ./
USER 65534:65534
EXPOSE 8144
CMD ["python","-m","http.server","8144","--bind","0.0.0.0"]
