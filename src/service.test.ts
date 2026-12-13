import { describe, expect, it } from "vitest"

import { MeilisearchProductService } from "./index"

describe("@merakla/medusa-v2-meilisearch-ai", () => {
  it("indexes and searches Medusa product documents", async () => {
    const calls: string[] = []
    const mockFetch = (async (url: string) => {
      calls.push(url)
      if (url.endsWith("/documents")) {
        return new Response(JSON.stringify({ taskUid: 42 }), { status: 202 })
      }
      return new Response(
        JSON.stringify({
          hits: [{ id: "prod_1", title: "Heavyweight Hoodie", handle: "hoodie" }],
          estimatedTotalHits: 1,
          processingTimeMs: 3,
        }),
        { status: 200 }
      )
    }) as unknown as typeof fetch

    const service = new MeilisearchProductService(
      { host: "http://127.0.0.1:7700", apiKey: "master_key" },
      mockFetch
    )

    const indexed = await service.indexProducts([
      { id: "prod_1", title: "Heavyweight Hoodie", handle: "hoodie" },
    ])
    expect(indexed.taskUid).toBe(42)

    const result = await service.search("hoddie")
    expect(result.hits).toHaveLength(1)
    expect(result.processingTimeMs).toBe(3)
    expect(calls).toHaveLength(2)
  })
})
