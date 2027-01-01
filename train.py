"""Train and export a compact linear topic classifier for offline inference."""
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import json

texts, labels = [], []
for line in Path('training.txt').read_text().splitlines():
    topic, *examples = line.split('|')
    texts.extend(examples)
    labels.extend([topic]*len(examples))
vectorizer = TfidfVectorizer(token_pattern=r'[a-z]{3,}',stop_words='english')
features = vectorizer.fit_transform(texts)
model = LogisticRegression(C=8, class_weight='balanced', max_iter=500).fit(features,labels)
weights = {word:[round(float(vectorizer.idf_[i]),6),*model.coef_[:,i].round(6).tolist()]
           for word,i in vectorizer.vocabulary_.items()}
result = dict(labels=model.classes_.tolist(),bias=model.intercept_.round(6).tolist(),weights=weights)
Path('model.json').write_text(json.dumps(result,separators=(',',':')))
print(len(texts),'examples',len(weights),'features')
