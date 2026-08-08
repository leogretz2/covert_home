import type {
  Listing,
  ListingPreview,
  ListingsResponse,
  ListingResponse,
  ListingImagesResponse,
} from "./types";

export class MlsApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
  ) {}

  private async get<T>(path: string): Promise<T> {
    console.log(`${this.baseUrl}${path}`);
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: { "x-api-key": this.apiKey },
    });
    if (!res.ok) {
      throw new Error(`MlsApi ${path} → ${res.status} ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }

  async listListings(): Promise<ListingPreview[]> {
    const data = await this.get<ListingsResponse>("/api/listings");
    return data.listings;
  }

  async getListing(id: string): Promise<Listing> {
    const data = await this.get<ListingResponse>(`/api/listings/${id}`);
    return data.listing;
  }

  async listImageIds(listingId: string): Promise<string[]> {
    const data = await this.get<ListingImagesResponse>(
      `/api/listings/${encodeURIComponent(listingId)}/images`,
    );
    return data.imageIds;
  }

  async getImage(
    listingId: string,
    imageId: string,
  ): Promise<{ data: ArrayBuffer; contentType: string }> {
    const path = `/api/listings/${encodeURIComponent(listingId)}/images/${encodeURIComponent(imageId)}`;
    console.log(`${this.baseUrl}${path}`);
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: { "x-api-key": this.apiKey },
    });
    if (!res.ok) {
      throw new Error(`MlsApi ${path} → ${res.status} ${res.statusText}`);
    }

    return {
      data: await res.arrayBuffer(),
      contentType: res.headers.get("content-type") ?? "image/jpeg",
    };
  }
}
