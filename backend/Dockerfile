FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim

WORKDIR /app

COPY . .

# uvを使って依存関係を同期（インストール）
RUN uv sync --frozen

# FastAPIのデフォルトポートを開放
EXPOSE 8000

# uv経由でサーバー(uvicorn)を起動
CMD ["uv", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]