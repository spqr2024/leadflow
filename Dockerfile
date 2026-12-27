FROM node:24.24.0-bookworm-slim
WORKDIR /app
RUN npm install -g pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY tools ./tools
COPY database ./database
CMD ["node","tools/adapter.mjs"]
