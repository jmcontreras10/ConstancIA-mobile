FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:0.14 /uv /bin/uv
# Outside /srv, so the folder mounted there while developing never hides it.
ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_LINK_MODE=copy PATH=/opt/venv/bin:$PATH PYTHONDONTWRITEBYTECODE=1
WORKDIR /srv
COPY pyproject.toml uv.lock ./
# The development image adds the tools that check the code: --build-arg SYNC_ARGS=""
ARG SYNC_ARGS="--no-dev"
RUN uv sync --frozen $SYNC_ARGS
COPY app ./app
RUN useradd --system api
USER api
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
