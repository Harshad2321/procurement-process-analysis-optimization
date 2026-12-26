FROM python:3.12-slim
WORKDIR /review
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
COPY data/mart.db data/mart.db
USER 65534:65534
ENV BIND=0.0.0.0 PORT=8079
EXPOSE 8079
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["python","-c","import os,urllib.request; urllib.request.urlopen('http://127.0.0.1:'+os.environ['PORT']+'/readyz', timeout=3).close()"]
CMD ["python","app/server.py"]
