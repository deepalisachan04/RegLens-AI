"""Fit latent semantic vectors and a query lexicon from the training corpus."""
import json
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize
rows=[r.split('|') for r in Path('training.txt').read_text().splitlines()]
queries={r[0]:' '.join(r[1:]) for r in rows}
corpus=list(queries.values())+[q for r in rows for q in r[1:]]
tf=TfidfVectorizer(stop_words='english',token_pattern=r'[a-z]{3,}')
x=tf.fit_transform(corpus)
svd=TruncatedSVD(n_components=18,random_state=18,n_iter=12).fit(x)
v=normalize(svd.transform(x))
data={'words':{t:(svd.components_[:,i]*tf.idf_[i]).round(5).tolist() for t,i in tf.vocabulary_.items()},
      'queries':{t:[v[i].round(5).tolist(),[tf.get_feature_names_out()[j] for j in x[i].indices]] for i,t in enumerate(queries)}}
Path('vectors.json').write_text(json.dumps(data,separators=(',',':')))
