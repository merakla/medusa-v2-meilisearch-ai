export interface MeilisearchModuleOptions {
  host: string
  apiKey: string
  indexName?: string
}

export interface MedusaProductDocument {
  id: string
  title: string
  handle: string
  description?: string | null
  thumbnail?: string | null
  categories?: string[]
  minPrice?: number
}

export interface SearchResult<T = MedusaProductDocument> {
  hits: T[]
  estimatedTotalHits: number
  processingTimeMs: number
}

export class MeilisearchProductService {
  private readonly host: string
  private readonly apiKey: string
  private readonly indexName: string
  private readonly fetchImpl: typeof fetch

  constructor(options: MeilisearchModuleOptions, fetchImpl: typeof fetch = fetch) {
    if (!options?.host) {
      throw new Error("[@merakla/medusa-v2-meilisearch-ai] Missing host option.")
    }
    if (!options?.apiKey) {
      throw new Error("[@merakla/medusa-v2-meilisearch-ai] Missing apiKey option.")
    }
    this.host = options.host.replace(/\/$/, "")
    this.apiKey = options.apiKey
    this.indexName = options.indexName || "products"
    this.fetchImpl = fetchImpl
  }

  private headers(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey}`,
    }
  }

  async indexProducts(docs: MedusaProductDocument[]): Promise<{ taskUid: number }> {
    const res = await this.fetchImpl(
      `${this.host}/indexes/${this.indexName}/documents`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(docs),
      }
    )
    if (!res.ok) {
      throw new Error(`Meilisearch index error: HTTP ${res.status}`)
    }
    return (await res.json()) as { taskUid: number }
  }

  async deleteProduct(id: string): Promise<void> {
    const res = await this.fetchImpl(
      `${this.host}/indexes/${this.indexName}/documents/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: this.headers(),
      }
    )
    if (!res.ok) {
      throw new Error(`Meilisearch delete error: HTTP ${res.status}`)
    }
  }

  async search(
    query: string,
    options?: { limit?: number; filter?: string }
  ): Promise<SearchResult> {
    const res = await this.fetchImpl(
      `${this.host}/indexes/${this.indexName}/search`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          q: query,
          limit: options?.limit ?? 12,
          ...(options?.filter ? { filter: options.filter } : {}),
        }),
      }
    )
    if (!res.ok) {
      throw new Error(`Meilisearch search error: HTTP ${res.status}`)
    }
    return (await res.json()) as SearchResult
  }
}
