FROM node:20-alpine

WORKDIR /app

# パッケージ定義をコピーしてインストール
COPY package*.json ./
RUN npm install

# ソースコードをコピー
COPY . .

# Viteのデフォルトポートを開放
EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host"]