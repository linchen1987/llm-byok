import { describe, expect, it } from "vitest";
import { createRegistry } from "../src/registry.js";
import type { ProviderDef } from "../src/types.js";

const customProvider: ProviderDef = {
  id: "my-company",
  name: "My Company",
  adapter: "openai-compatible",
  apiBase: "https://llm.example.com/v1",
  models: [
    { id: "my-model-v1", name: "My Model V1" },
    { id: "my-model-v2", name: "My Model V2", capabilities: ["chat", "vision"] },
  ],
};

describe("createRegistry", () => {
  describe("default registry", () => {
    const registry = createRegistry();

    it("has providers", () => {
      expect(registry.providers.length).toBeGreaterThan(0);
    });

    it("getProvider returns a known provider", () => {
      const openai = registry.getProvider("openai");
      expect(openai).toBeDefined();
      expect(openai!.id).toBe("openai");
      expect(openai!.models.length).toBeGreaterThan(0);
    });

    it("getProvider returns undefined for unknown", () => {
      expect(registry.getProvider("nonexistent")).toBeUndefined();
    });

    it("getModels returns models for a known provider", () => {
      const models = registry.getModels("openai");
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].id).toBeDefined();
    });

    it("getModels returns empty for unknown provider", () => {
      expect(registry.getModels("nonexistent")).toEqual([]);
    });

    it("getProviderAndModel resolves a valid pair", () => {
      const openai = registry.getProvider("openai");
      const modelId = openai!.models[0].id;
      const result = registry.getProviderAndModel("openai", modelId);
      expect(result).toBeDefined();
      expect(result!.provider.id).toBe("openai");
      expect(result!.model.id).toBe(modelId);
    });

    it("getProviderAndModel returns undefined for invalid pair", () => {
      expect(registry.getProviderAndModel("openai", "nonexistent-model")).toBeUndefined();
      expect(registry.getProviderAndModel("nonexistent", "gpt-4o")).toBeUndefined();
    });

    it("validateConfig accepts valid config", () => {
      const openai = registry.getProvider("openai");
      const modelId = openai!.models[0].id;
      const result = registry.validateConfig({
        provider: "openai",
        model: modelId,
        apiKey: "sk-test",
      });
      expect(result.valid).toBe(true);
    });

    it("validateConfig rejects missing apiKey", () => {
      const result = registry.validateConfig({
        provider: "openai",
        model: "gpt-4o",
        apiKey: "",
      });
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors).toContain("apiKey is required");
      }
    });

    it("validateConfig rejects unknown provider", () => {
      const result = registry.validateConfig({
        provider: "unknown",
        model: "any",
        apiKey: "key",
      });
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors[0]).toContain("unknown");
      }
    });

    it("validateConfig rejects unknown model for known provider", () => {
      const result = registry.validateConfig({
        provider: "openai",
        model: "nonexistent-model",
        apiKey: "key",
      });
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors[0]).toContain("nonexistent-model");
      }
    });
  });

  describe("fully custom data", () => {
    const registry = createRegistry({ data: [customProvider] });

    it("contains only custom providers", () => {
      expect(registry.providers).toHaveLength(1);
      expect(registry.providers[0].id).toBe("my-company");
    });

    it("does not contain SDK defaults", () => {
      expect(registry.getProvider("openai")).toBeUndefined();
    });

    it("resolves custom provider and models", () => {
      expect(registry.getProvider("my-company")).toBeDefined();
      expect(registry.getModels("my-company")).toHaveLength(2);
    });

    it("getProviderAndModel works for custom data", () => {
      const result = registry.getProviderAndModel("my-company", "my-model-v2");
      expect(result).toBeDefined();
      expect(result!.model.name).toBe("My Model V2");
    });

    it("validateConfig works against custom data", () => {
      const result = registry.validateConfig({
        provider: "my-company",
        model: "my-model-v1",
        apiKey: "key",
      });
      expect(result.valid).toBe(true);
    });
  });

  describe("merged data", () => {
    const registry = createRegistry({ extra: [customProvider] });

    it("contains both SDK defaults and custom", () => {
      expect(registry.getProvider("openai")).toBeDefined();
      expect(registry.getProvider("my-company")).toBeDefined();
    });

    it("has more providers than default alone", () => {
      const defaultOnly = createRegistry();
      expect(registry.providers.length).toBe(defaultOnly.providers.length + 1);
    });

    it("custom provider models are accessible", () => {
      const models = registry.getModels("my-company");
      expect(models).toHaveLength(2);
      expect(models[1].capabilities).toEqual(["chat", "vision"]);
    });

    it("deep merges models when extra has overlapping provider id", () => {
      const overlay: ProviderDef = {
        id: "my-company",
        name: "My Company Updated",
        adapter: "openai-compatible",
        apiBase: "https://llm.example.com/v2",
        models: [{ id: "my-model-v3", name: "My Model V3" }],
      };
      const reg = createRegistry({ extra: [customProvider, overlay] });

      const p = reg.getProvider("my-company")!;
      expect(p.name).toBe("My Company Updated");
      expect(p.apiBase).toBe("https://llm.example.com/v2");
      expect(p.models).toHaveLength(3);
      expect(p.models.map((m) => m.id)).toContain("my-model-v1");
      expect(p.models.map((m) => m.id)).toContain("my-model-v3");
    });

    it("validateConfig validates against merged data", () => {
      expect(
        registry.validateConfig({
          provider: "my-company",
          model: "my-model-v1",
          apiKey: "key",
        }).valid,
      ).toBe(true);

      expect(
        registry.validateConfig({
          provider: "my-company",
          model: "nonexistent",
          apiKey: "key",
        }).valid,
      ).toBe(false);
    });
  });
});
