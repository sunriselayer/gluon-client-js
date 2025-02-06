import { TimestampJson } from "@bufbuild/protobuf/wkt";
import { Any, anyPack, timestampFromDate } from "@bufbuild/protobuf/wkt";
import {
  BaseOrder,
  BaseOrderSchema,
  OrderDirection,
} from "./types/gluon/order";
import { Decimal } from "decimal.js";
import { create } from "@bufbuild/protobuf";
import { SpotOrderSchema } from "./types/gluon/spot";
import {
  PerpPositionCancelOrderSchema,
  PerpPositionCreateOrderSchema,
} from "./types/gluon/perp";

export type WebSocketResponse =
  | {
      ordersSnapshot: { orders: Order[] };
    }
  | {
      newOrder: { order: Order };
    }
  | {
      newContract: { contract: Contract };
    }
  | {
      orderCancelled: {
        orderHash: string;
      };
    };

export enum EngineOrderDirection {
  UNSPECIFIED = "ORDER_DIRECTION_UNSPECIFIED",
  BUY = "ORDER_DIRECTION_BUY",
  SELL = "ORDER_DIRECTION_SELL",
}

export type Order = {
  hash: string;
  address: string;
  direction: EngineOrderDirection;
  amount: string;
  limitPrice: string;
  expiry: TimestampJson;
};

export type Contract = {
  orderHashBuyer: string;
  orderHashSeller: string;
  price: string;
  quantity: string;
  timestamp: TimestampJson;
};

function createBaseOrder(
  address: string,
  denomBase: string,
  denomQuote: string,
  direction: OrderDirection,
  amount: Decimal,
  limitPrice: Decimal | null,
  expiry: Date
): BaseOrder {
  if (!address) {
    throw new Error("Address is required.");
  }

  if (!denomBase) {
    throw new Error("Denom base is required.");
  }
  if (!denomQuote) {
    throw new Error("Denom quote is required.");
  }

  if (direction === OrderDirection.UNSPECIFIED) {
    throw new Error("Direction must be specified.");
  }

  if (!amount.isPositive()) {
    throw new Error("Amount must be positive.");
  }
  if (!amount.isInteger()) {
    throw new Error("Amount must be an integer.");
  }

  if (limitPrice && !limitPrice.isPositive()) {
    throw new Error("Limit price must be positive.");
  }

  let now = new Date();
  if (expiry < now) {
    throw new Error("Expiry must be in the future.");
  }

  const base = create(BaseOrderSchema, {
    address,
    denomBase,
    denomQuote,
    direction,
    amount: amount.toString(),
    limitPrice: limitPrice?.toString(),
    expiry: timestampFromDate(expiry),
  });

  return base;
}

export function createSpotOrder(
  address: string,
  denomBase: string,
  denomQuote: string,
  direction: OrderDirection,
  amount: Decimal,
  limitPrice: Decimal | null,
  expiry: Date
): Any {
  const base = createBaseOrder(
    address,
    denomBase,
    denomQuote,
    direction,
    amount,
    limitPrice,
    expiry
  );
  const order = create(SpotOrderSchema, {
    base,
  });

  return anyPack(SpotOrderSchema, order);
}

export function createPerpPositionCreateOrder(
  address: string,
  denomBase: string,
  denomQuote: string,
  direction: OrderDirection,
  amount: Decimal,
  limitPrice: Decimal | null,
  expiry: Date,
  isIsolatedMargin: boolean,
  marginAmount: Decimal | null
): Any {
  if (isIsolatedMargin && !marginAmount) {
    throw new Error("Margin amount is required for isolated margin.");
  }

  const base = createBaseOrder(
    address,
    denomBase,
    denomQuote,
    direction,
    amount,
    limitPrice,
    expiry
  );
  const order = create(PerpPositionCreateOrderSchema, {
    base,
    isIsolatedMargin,
    marginAmount: marginAmount?.toString(),
  });

  return anyPack(PerpPositionCreateOrderSchema, order);
}

export function createPerpPositionCancelOrder(
  address: string,
  denomBase: string,
  denomQuote: string,
  direction: OrderDirection,
  amount: Decimal,
  limitPrice: Decimal | null,
  expiry: Date,
  positionOrderHash: string
): Any {
  if (!positionOrderHash) {
    throw new Error("Position order hash is required.");
  }

  const base = createBaseOrder(
    address,
    denomBase,
    denomQuote,
    direction,
    amount,
    limitPrice,
    expiry
  );
  const order = create(PerpPositionCancelOrderSchema, {
    base,
    positionOrderHash,
  });

  return anyPack(PerpPositionCancelOrderSchema, order);
}
