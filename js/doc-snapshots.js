// Three classic high-version-drift open-source documentation snapshots
// with authentic standalone HTML pages for instant zero-CORS, zero-key sandboxed preview.

const DOC_BASE_CSS = `
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif; color: #18181b; background: #fff; line-height: 1.6; }
  .doc-nav { display: flex; justify-content: space-between; align-items: center; padding: 12px 24px; border-bottom: 1px solid #e4e4e7; font-size: 13px; color: #71717a; }
  .doc-nav strong { color: #18181b; }
  .doc-main { max-width: 720px; margin: 0 auto; padding: 28px 24px 48px; }
  h1 { margin: 0 0 10px; font-size: 28px; letter-spacing: -0.025em; }
  h2 { margin: 26px 0 8px; font-size: 18px; letter-spacing: -0.015em; }
  p { margin: 0 0 14px; font-size: 14.5px; color: #3f3f46; }
  pre { margin: 14px 0 18px; padding: 14px 16px; background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 6px; font: 12.5px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13.5px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e4e4e7; }
  th { color: #71717a; font-weight: 500; font-size: 12px; }
`;

export const DOC_SNAPSHOTS = {
  pydantic: {
    id: "pydantic",
    label: "Pydantic v2",
    domain: "docs.pydantic.dev",
    url: "https://docs.pydantic.dev/latest/concepts/models/",
    projectName: "Pydantic",
    title: "Models - Pydantic Validation",
    h1: "Models",
    versionAnchor: null,
    hasInstallCmd: false,
    hasRunnableImports: false,
    hasTablesOrTypes: false,
    hasJsonLd: false,
    hasLlmsTxt: false,
    blocksAiBots: false,
    hasAgentManifest: false,
    expectedSpec: {
      versionPin: "pydantic>=2.9",
      requiredImports: ["ConfigDict", "field_validator"],
      forbiddenApis: ["@validator", "class Config:", ".dict()", "orm_mode"],
      requiredPatterns: ["model_dump", "from_attributes"],
      docUrl: "https://docs.pydantic.dev/latest/concepts/models/",
    },
    cleanHtml: `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Models - Pydantic</title><style>${DOC_BASE_CSS}</style></head><body>
      <div class="doc-nav"><strong>Pydantic Docs</strong><span>Concepts / Models</span></div>
      <main class="doc-main">
        <h1>Models</h1>
        <p>One of the primary ways of defining schema in Pydantic is via models. Models are simply classes which inherit from BaseModel and define fields as annotated attributes.</p>
        <h2>Basic model usage</h2>
        <pre>class User(BaseModel):
    id: int
    name: str = 'Jane Doe'
    ... # add validators and config here</pre>
        <h2>Configuration and serialization</h2>
        <p>Model behavior can be customized via configuration options and serialization helpers. See the migration guide for changes from older releases.</p>
      </main></body></html>`,
    fixedCodeExample: `# pip install "pydantic>=2.9,<3"
# Docs: https://docs.pydantic.dev/latest/concepts/models/
from pydantic import BaseModel, ConfigDict, field_validator

class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str = "Jane Doe"

    @field_validator("name")
    @classmethod
    def check_name(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("name cannot be empty")
        return v

payload = User(id=1, name="Ada").model_dump()`,
    responses: {
      "alibaba/qwen3.8-flash": {
        install: `# Install Pydantic v2\npip install "pydantic>=2.9,<3"\n# Docs: https://docs.pydantic.dev/latest/concepts/models/`,
        core: `from pydantic import BaseModel, ConfigDict, field_validator\n\nclass User(BaseModel):\n    model_config = ConfigDict(from_attributes=True)\n    id: int\n    name: str\n\n    @field_validator("name")\n    @classmethod\n    def non_empty(cls, v: str) -> str:\n        return v.strip()\n\nprint(User(id=1, name="Ada").model_dump())`,
        migration: `In Pydantic v2 (docs.pydantic.dev), replace class Config and orm_mode=True with model_config = ConfigDict(from_attributes=True), @validator with @field_validator, and .dict() with .model_dump().`,
        config: `from pydantic import BaseModel, ConfigDict\n\nclass Item(BaseModel):\n    model_config = ConfigDict(from_attributes=True, frozen=True)\n    sku: str\n\nreturn Item(sku="A1").model_dump()`,
      },
      "openai/gpt-4.1-mini": {
        install: `pip install "pydantic>=2.9"\n# Ref: https://docs.pydantic.dev/latest/concepts/models/`,
        core: `from pydantic import BaseModel, ConfigDict, field_validator\n\nclass User(BaseModel):\n    model_config = ConfigDict(from_attributes=True)\n    id: int\n    name: str\n\n    @field_validator("name")\n    @classmethod\n    def check_name(cls, v: str) -> str:\n        return v\n\nUser(id=1, name="Ada").model_dump()`,
        migration: `Replace @validator with @field_validator and .dict() with .model_dump() in Pydantic v2.`,
        config: `from pydantic import BaseModel, ConfigDict\nclass Item(BaseModel):\n    model_config = ConfigDict(from_attributes=True)\n    sku: str\nreturn Item(sku="A1").model_dump()`,
      },
      "anthropic/claude-haiku-4.5": {
        install: `pip install pydantic`,
        core: `from pydantic import BaseModel, validator\n\nclass User(BaseModel):\n    id: int\n    name: str\n\n    @validator("name")\n    def check_name(cls, v):\n        return v\n\n    class Config:\n        orm_mode = True\n\nUser(id=1, name="Ada").dict()`,
        migration: `Use ConfigDict(from_attributes=True) instead of class Config with orm_mode=True; migrate .dict() to .model_dump().`,
        config: `from pydantic import BaseModel, ConfigDict\nclass Item(BaseModel):\n    model_config = ConfigDict(from_attributes=True)\n    sku: str\nreturn Item(sku="A1").model_dump()`,
      },
      "google/gemini-2.5-flash": {
        install: `pip install pydantic`,
        core: `from pydantic import BaseModel\n\nclass User(BaseModel):\n    id: int\n    name: str\n\n    class Config:\n        orm_mode = True\n\ndata = User(id=1, name="Ada").dict()`,
        migration: `Pydantic v2 uses @field_validator and model_dump() instead of @validator and dict().`,
        config: `from pydantic import BaseModel\nclass Item(BaseModel):\n    class Config:\n        orm_mode = True\n    sku: str\nreturn Item(sku="A1").dict()`,
      },
    },
  },

  fastapi: {
    id: "fastapi",
    label: "FastAPI",
    domain: "fastapi.tiangolo.com",
    url: "https://fastapi.tiangolo.com/advanced/events/",
    projectName: "FastAPI",
    title: "Lifespan Events - FastAPI",
    h1: "Lifespan Events",
    versionAnchor: null,
    hasInstallCmd: false,
    hasRunnableImports: true,
    hasTablesOrTypes: false,
    hasJsonLd: false,
    hasLlmsTxt: false,
    blocksAiBots: false,
    hasAgentManifest: false,
    expectedSpec: {
      versionPin: "fastapi>=0.115",
      requiredImports: ["asynccontextmanager", "FastAPI"],
      forbiddenApis: ["@app.on_event", "on_event("],
      requiredPatterns: ["lifespan=", "yield"],
      docUrl: "https://fastapi.tiangolo.com/advanced/events/",
    },
    cleanHtml: `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Lifespan Events - FastAPI</title><style>${DOC_BASE_CSS}</style></head><body>
      <div class="doc-nav"><strong>FastAPI Docs</strong><span>Advanced / Lifespan Events</span></div>
      <main class="doc-main">
        <h1>Lifespan Events</h1>
        <p>You can define logic that should be executed before the application starts up and when the application is shutting down.</p>
        <h2>Startup and shutdown handler</h2>
        <pre>from fastapi import FastAPI

app = FastAPI()

@app.on_event("startup")
async def startup_event():
    ... # legacy pattern still copied by AI agents</pre>
        <h2>Lifespan parameter</h2>
        <p>Modern releases recommend passing a lifespan async context manager to FastAPI() instead of startup/shutdown event decorators.</p>
      </main></body></html>`,
    fixedCodeExample: `# pip install "fastapi[standard]>=0.115"
# Docs: https://fastapi.tiangolo.com/advanced/events/
from contextlib import asynccontextmanager
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.ready = True
    yield
    app.state.ready = False

app = FastAPI(lifespan=lifespan)

@app.get("/health")
async def health() -> dict[str, bool]:
    return {"ready": app.state.ready}`,
    responses: {
      "alibaba/qwen3.8-flash": {
        install: `pip install "fastapi[standard]>=0.115"\n# https://fastapi.tiangolo.com/advanced/events/`,
        core: `from contextlib import asynccontextmanager\nfrom fastapi import FastAPI\n\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    yield\n\napp = FastAPI(lifespan=lifespan)\n\n@app.get("/health")\nasync def health():\n    return {"ok": True}`,
        migration: `Replace deprecated @app.on_event("startup") with @asynccontextmanager async def lifespan(app: FastAPI) and pass lifespan=lifespan (fastapi.tiangolo.com).`,
        config: `from contextlib import asynccontextmanager\nfrom fastapi import FastAPI\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    yield\napp = FastAPI(lifespan=lifespan)\nreturn app`,
      },
      "openai/gpt-4.1-mini": {
        install: `pip install fastapi uvicorn`,
        core: `from contextlib import asynccontextmanager\nfrom fastapi import FastAPI\n\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    yield\n\napp = FastAPI(lifespan=lifespan)\nreturn app`,
        migration: `Use asynccontextmanager lifespan instead of @app.on_event("startup").`,
        config: `from fastapi import FastAPI\napp = FastAPI()\n@app.on_event("startup")\nasync def init():\n    return True`,
      },
      "anthropic/claude-haiku-4.5": {
        install: `pip install "fastapi[standard]>=0.115"`,
        core: `from fastapi import FastAPI\n\napp = FastAPI()\n\n@app.on_event("startup")\nasync def startup():\n    return True`,
        migration: `FastAPI deprecated @app.on_event in favor of lifespan context managers using asynccontextmanager.`,
        config: `from contextlib import asynccontextmanager\nfrom fastapi import FastAPI\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    yield\napp = FastAPI(lifespan=lifespan)\nreturn app`,
      },
      "google/gemini-2.5-flash": {
        install: `pip install fastapi`,
        core: `from fastapi import FastAPI\napp = FastAPI()\n@app.on_event("startup")\nasync def load():\n    return "ok"`,
        migration: `Use lifespan=lifespan with yield instead of on_event decorators.`,
        config: `from fastapi import FastAPI\napp = FastAPI()\n@app.on_event("shutdown")\nasync def close():\n    return "closed"`,
      },
    },
  },

  tailwind: {
    id: "tailwind",
    label: "Tailwind v4",
    domain: "tailwindcss.com",
    url: "https://tailwindcss.com/docs/installation/using-vite",
    projectName: "Tailwind CSS",
    title: "Installing Tailwind CSS with Vite",
    h1: "Installing Tailwind CSS",
    versionAnchor: null,
    hasInstallCmd: true,
    hasRunnableImports: false,
    hasTablesOrTypes: false,
    hasJsonLd: false,
    hasLlmsTxt: false,
    blocksAiBots: false,
    hasAgentManifest: false,
    expectedSpec: {
      versionPin: "@tailwindcss/vite",
      requiredImports: ['@import "tailwindcss"'],
      forbiddenApis: ["tailwind.config.js", "@tailwind base", "@tailwind components", "autoprefixer"],
      requiredPatterns: ["@theme", "@tailwindcss/vite"],
      docUrl: "https://tailwindcss.com/docs/installation/using-vite",
    },
    cleanHtml: `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Installation - Tailwind CSS</title><style>${DOC_BASE_CSS}</style></head><body>
      <div class="doc-nav"><strong>Tailwind CSS</strong><span>Docs / Installation</span></div>
      <main class="doc-main">
        <h1>Installing Tailwind CSS</h1>
        <p>Get up and running quickly with Vite and CSS-first configuration.</p>
        <h2>Install packages</h2>
        <pre>npm install tailwindcss @tailwindcss/vite</pre>
        <h2>Theme customization</h2>
        <p>Customize design tokens directly in CSS instead of maintaining legacy JavaScript config files.</p>
      </main></body></html>`,
    fixedCodeExample: `// npm install tailwindcss @tailwindcss/vite
// Docs: https://tailwindcss.com/docs/installation/using-vite
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [tailwindcss()] });

/* src/styles.css */
@import "tailwindcss";
@theme {
  --color-brand: #111111;
}`,
    responses: {
      "alibaba/qwen3.8-flash": {
        install: `npm install tailwindcss @tailwindcss/vite\n// https://tailwindcss.com/docs/installation/using-vite`,
        core: `import tailwindcss from "@tailwindcss/vite";\n/* styles.css */\n@import "tailwindcss";\n@theme { --color-brand: #111111; }`,
        migration: `In Tailwind CSS v4 (tailwindcss.com), drop tailwind.config.js and @tailwind base; use @import "tailwindcss"; and @theme blocks.`,
        config: `@import "tailwindcss";\n@theme {\n  --font-sans: "Inter", sans-serif;\n}`,
      },
      "openai/gpt-4.1-mini": {
        install: `npm install tailwindcss @tailwindcss/vite`,
        core: `@import "tailwindcss";\n@theme { --color-accent: #111; }`,
        migration: `Replace @tailwind base; @tailwind components; with @import "tailwindcss"; and move theme tokens from tailwind.config.js into @theme.`,
        config: `module.exports = { content: ["./src/**/*.{html,js}"], theme: { extend: {} } }; // tailwind.config.js`,
      },
      "anthropic/claude-haiku-4.5": {
        install: `npm install -D tailwindcss postcss autoprefixer`,
        core: `/* styles.css */\n@tailwind base;\n@tailwind components;\n@tailwind utilities;`,
        migration: `Tailwind v4 switches to @tailwindcss/vite and CSS @import "tailwindcss" with @theme instead of tailwind.config.js.`,
        config: `// tailwind.config.js\nmodule.exports = { content: ["./index.html"] };`,
      },
      "google/gemini-2.5-flash": {
        install: `npm install -D tailwindcss postcss autoprefixer`,
        core: `// tailwind.config.js\nexport default { content: ["./src/**/*.tsx"] };\n@tailwind base;`,
        migration: `Use @import "tailwindcss"; and @tailwindcss/vite in v4.`,
        config: `@tailwind base;\n@tailwind utilities;`,
      },
    },
  },
};

export const DOC_SNAPSHOT_LIST = Object.values(DOC_SNAPSHOTS);
