FROM python:3.12-slim
WORKDIR /review
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
COPY data/mart.db data/mart.db
USER 65534:65534
ENV BIND=0.0.0.0 PORT=8079
EXPOSE 8079
CMD ["python","app/server.py"]
