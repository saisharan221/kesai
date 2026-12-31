import { describe, expect, it } from "bun:test";
import { productIdentityJsonLd } from "./product-identity.ts";
import { jsonLdScript } from "./seo.ts";

describe("productIdentityJsonLd", () => {
  it("identifies the platform and links it to the website", () => {
    const data = productIdentityJsonLd("https://kesai.dev/", "Kesai");
    expect(data["@type"]).toBe("SoftwareApplication");
    expect(data["@id"]).toBe("https://kesai.dev/#software");
    expect(data.name).toBe("Kesai");
    expect(data.url).toBe("https://kesai.dev/");
    expect(data.applicationCategory).toBe("DeveloperApplication");
    expect(data.isRelatedTo).toEqual({ "@id": "https://kesai.dev/#website" });
    expect(data.description).toContain("across component libraries");
    expect(data.description).toContain("supported components");
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data).not.toHaveProperty("offers");
  });

  it("uses the configured identity and escapes script content", () => {
    const data = productIdentityJsonLd("https://example.com///", "Example </script>");
    expect(data.url).toBe("https://example.com/");
    const script = jsonLdScript(data);
    expect(script.children).not.toContain("</script>");
    expect(JSON.parse(script.children).name).toBe("Example </script>");
  });
});
