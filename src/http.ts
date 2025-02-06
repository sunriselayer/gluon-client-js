import { Axios } from "axios";
import { Order } from "./api-types";
import { Buffer } from "buffer";
import { Any } from "@bufbuild/protobuf/wkt";

export class HttpClient {
  private axios: Axios;

  constructor(baseUrl: string) {
    this.axios = new Axios({
      baseURL: baseUrl,
    });
  }

  async getOrderbook(): Promise<Order[]> {
    const response = await this.axios.get("/orderbook");
    return response.data;
  }

  async prepareCreateOrder(
    order: Any,
    pairingIndex: string,
    sign: (msg: Uint8Array) => Promise<Uint8Array>
  ): Promise<Parameters<HttpClient["createOrder"]>> {
    const signature = await sign(order.value);

    return [order, pairingIndex, signature];
  }

  async createOrder(
    order: Any,
    pairingIndex: string,
    signature: Uint8Array
  ): Promise<void> {
    const orderValueBase64 = Buffer.from(order.value).toString("base64");
    const signatureBase64 = Buffer.from(signature).toString("base64");

    await this.axios.post("/orders", {
      order: {
        typeUrl: order.typeUrl,
        value: orderValueBase64,
      },
      pairingIndex,
      signature: signatureBase64,
    });
  }

  async cancelOrder(orderHash: string): Promise<void> {
    await this.axios.delete("/orders", {
      data: {
        orderHash,
      },
    });
  }
}
