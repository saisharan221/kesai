// Fictional seed for the local Medusa (copied by ../up.sh into the local app and run with
// `medusa exec`). Everything is made up: the store "Halden & Moss" (homewares), its products,
// collections and categories, customers on example.com, and their orders. No real brands, no real
// people, no product images (the admin shows its own placeholder).
//
// Idempotent: it does nothing when a product with the first handle already exists.

import type { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createCollectionsWorkflow,
  createCustomersWorkflow,
  createOrderFulfillmentWorkflow,
  createOrderPaymentCollectionWorkflow,
  createOrderShipmentWorkflow,
  createOrderWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  markOrderFulfillmentAsDeliveredWorkflow,
  markPaymentCollectionAsPaid,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows";

type Status = "published" | "draft" | "proposed";

const COLLECTIONS = ["Stoneware", "Linen", "Lighting", "Woodcraft"] as const;
const CATEGORIES = ["Kitchen", "Dining", "Bedroom", "Living room"] as const;
const TOWEL_COLOURS = ["Oat", "Moss", "Rust", "Slate"];

/** [title, handle, collection, category, status, base price in EUR cents → whole euros, sizes] */
const PRODUCTS: [
  string,
  string,
  (typeof COLLECTIONS)[number],
  (typeof CATEGORIES)[number],
  Status,
  number,
  string[],
][] = [
  ["Tidewater Mug", "tidewater-mug", "Stoneware", "Kitchen", "published", 18, ["250 ml", "350 ml"]],
  [
    "Basalt Dinner Plate",
    "basalt-dinner-plate",
    "Stoneware",
    "Dining",
    "published",
    24,
    ["24 cm", "28 cm"],
  ],
  [
    "Fennel Serving Bowl",
    "fennel-serving-bowl",
    "Stoneware",
    "Dining",
    "published",
    42,
    ["Medium", "Large"],
  ],
  [
    "Oriel Pour-over Set",
    "oriel-pour-over-set",
    "Stoneware",
    "Kitchen",
    "published",
    56,
    ["Standard"],
  ],
  ["Quarry Butter Dish", "quarry-butter-dish", "Stoneware", "Kitchen", "draft", 22, ["Standard"]],
  [
    "Saltmarsh Pasta Bowl",
    "saltmarsh-pasta-bowl",
    "Stoneware",
    "Dining",
    "published",
    26,
    ["Single", "Set of 4"],
  ],
  [
    "Harrow Linen Duvet Cover",
    "harrow-linen-duvet-cover",
    "Linen",
    "Bedroom",
    "published",
    164,
    ["Single", "Double", "King"],
  ],
  [
    "Wren Pillowcase Pair",
    "wren-pillowcase-pair",
    "Linen",
    "Bedroom",
    "published",
    48,
    ["Standard", "Oxford"],
  ],
  ["Moorland Throw", "moorland-throw", "Linen", "Living room", "published", 89, ["130 × 170 cm"]],
  [
    "Ashby Tea Towel",
    "ashby-tea-towel",
    "Linen",
    "Kitchen",
    "published",
    14,
    ["Single", "Pair", "Set of 4"],
  ],
  [
    "Cobble Table Runner",
    "cobble-table-runner",
    "Linen",
    "Dining",
    "proposed",
    38,
    ["180 cm", "240 cm"],
  ],
  [
    "Pennant Napkin Set",
    "pennant-napkin-set",
    "Linen",
    "Dining",
    "published",
    32,
    ["Set of 4", "Set of 8"],
  ],
  [
    "Lantern Pendant",
    "lantern-pendant",
    "Lighting",
    "Living room",
    "published",
    148,
    ["Small", "Large"],
  ],
  [
    "Ember Table Lamp",
    "ember-table-lamp",
    "Lighting",
    "Living room",
    "published",
    120,
    ["Chalk", "Charcoal"],
  ],
  [
    "Glimmer Wall Sconce",
    "glimmer-wall-sconce",
    "Lighting",
    "Bedroom",
    "draft",
    96,
    ["Brass", "Black"],
  ],
  [
    "Dusk Reading Light",
    "dusk-reading-light",
    "Lighting",
    "Bedroom",
    "published",
    78,
    ["Standard"],
  ],
  [
    "Hollin Chopping Board",
    "hollin-chopping-board",
    "Woodcraft",
    "Kitchen",
    "published",
    45,
    ["Small", "Large"],
  ],
  [
    "Alder Salad Servers",
    "alder-salad-servers",
    "Woodcraft",
    "Dining",
    "published",
    28,
    ["Standard"],
  ],
  [
    "Thistle Spice Rack",
    "thistle-spice-rack",
    "Woodcraft",
    "Kitchen",
    "proposed",
    64,
    ["Standard"],
  ],
  [
    "Larch Bedside Tray",
    "larch-bedside-tray",
    "Woodcraft",
    "Bedroom",
    "published",
    36,
    ["Oak", "Walnut"],
  ],
  [
    "Brindle Coaster Set",
    "brindle-coaster-set",
    "Woodcraft",
    "Living room",
    "published",
    19,
    ["Set of 4"],
  ],
  [
    "Copse Candle Holder",
    "copse-candle-holder",
    "Woodcraft",
    "Living room",
    "published",
    24,
    ["Single", "Trio"],
  ],
  [
    "Marram Storage Basket",
    "marram-storage-basket",
    "Linen",
    "Living room",
    "draft",
    52,
    ["Medium", "Large"],
  ],
  [
    "Shingle Water Carafe",
    "shingle-water-carafe",
    "Stoneware",
    "Dining",
    "published",
    34,
    ["1 litre"],
  ],
];

const CUSTOMERS: [string, string, string][] = [
  ["Ines", "Varga", "ines.varga@example.com"],
  ["Tobiah", "Okafor", "tobiah.okafor@example.com"],
  ["Marit", "Solberg", "marit.solberg@example.com"],
  ["Cass", "Delacroix", "cass.delacroix@example.com"],
  ["Rhoswen", "Pike", "rhoswen.pike@example.com"],
  ["Anouk", "Bramley", "anouk.bramley@example.com"],
  ["Lio", "Tanaka-Ross", "lio.tanakaross@example.com"],
  ["Fenna", "Achterberg", "fenna.achterberg@example.com"],
];

const ADDRESSES = [
  ["14 Wicker Lane", "Harbury", "HB1 4QT", "gb"],
  ["Kastanjelaan 9", "Veldhoven-Oost", "5501 AB", "nl"],
  ["Rue des Tilleuls 22", "Saint-Ambrel", "69410", "fr"],
  ["Lindenweg 3", "Oberstetten", "72401", "de"],
] as const;

export default async function seedKesai({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const fulfillment = container.resolve(Modules.FULFILLMENT);
  const salesChannelModule = container.resolve(Modules.SALES_CHANNEL);
  const storeModule = container.resolve(Modules.STORE);

  const { data: existing } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { handle: PRODUCTS[0][1] },
  });
  if (existing.length) {
    logger.info("kesai seed: Halden & Moss already seeded, nothing to do");
    return;
  }

  // Store, sales channel, currencies.
  const [store] = await storeModule.listStores();
  let [channel] = await salesChannelModule.listSalesChannels({ name: "Halden & Moss Web" });
  if (!channel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: "Halden & Moss Web" }] },
    });
    channel = result[0];
  }
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        name: "Halden & Moss",
        supported_currencies: [
          { currency_code: "eur", is_default: true },
          { currency_code: "gbp" },
        ],
        default_sales_channel_id: channel.id,
      },
    },
  });

  // Region, tax, stock location, shipping.
  const countries = ["gb", "nl", "fr", "de"];
  const { result: regions } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Europe",
          currency_code: "eur",
          countries,
          payment_providers: ["pp_system_default"],
        },
      ],
    },
  });
  const region = regions[0];
  await createTaxRegionsWorkflow(container).run({
    input: countries.map((country_code) => ({ country_code, provider_id: "tp_system" })),
  });
  const { result: locations } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        {
          name: "Harbury Workshop",
          address: { address_1: "2 Kiln Yard", city: "Harbury", country_code: "gb" },
        },
      ],
    },
  });
  const location = locations[0];
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  });
  const profiles = await fulfillment.listShippingProfiles({ type: "default" });
  const profile =
    profiles[0] ??
    (
      await createShippingProfilesWorkflow(container).run({
        input: { data: [{ name: "Default Shipping Profile", type: "default" }] },
      })
    ).result[0];
  const set = await fulfillment.createFulfillmentSets({
    name: "Harbury delivery",
    type: "shipping",
    service_zones: [
      {
        name: "Europe",
        geo_zones: countries.map((country_code) => ({ country_code, type: "country" as const })),
      },
    ],
  });
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
  });
  const { result: options } = await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Standard delivery",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: set.service_zones[0].id,
        shipping_profile_id: profile.id,
        type: { label: "Standard", description: "3–5 working days", code: "standard" },
        prices: [
          { currency_code: "eur", amount: 6 },
          { region_id: region.id, amount: 6 },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  });
  const shipping = options[0];
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: location.id, add: [channel.id] },
  });
  const { result: keys } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [{ title: "Halden & Moss storefront", type: "publishable", created_by: "" }],
    },
  });
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: keys[0].id, add: [channel.id] },
  });

  // Catalogue.
  const { result: collections } = await createCollectionsWorkflow(container).run({
    input: {
      collections: COLLECTIONS.map((title) => ({ title, handle: title.toLowerCase() })),
    },
  });
  const { result: categories } = await createProductCategoriesWorkflow(container).run({
    input: {
      product_categories: CATEGORIES.map((name) => ({ name, is_active: true })),
    },
  });
  const collectionId = (t: string) => collections.find((c) => c.title === t)?.id;
  const categoryId = (n: string) => categories.find((c) => c.name === n)?.id as string;
  const statusOf: Record<Status, ProductStatus> = {
    published: ProductStatus.PUBLISHED,
    draft: ProductStatus.DRAFT,
    proposed: ProductStatus.PROPOSED,
  };
  const { result: products } = await createProductsWorkflow(container).run({
    input: {
      products: PRODUCTS.map(([title, handle, col, cat, status, price, sizes], i) => ({
        title,
        handle,
        status: statusOf[status],
        description: `${title}: made in small batches at the Halden & Moss workshop.`,
        collection_id: collectionId(col),
        category_ids: [categoryId(cat)],
        shipping_profile_id: profile.id,
        weight: 400 + i * 35,
        // The tea towel comes in four colours too: 12 variants, so its variant table pages.
        options:
          handle === "ashby-tea-towel"
            ? [
                { title: "Colour", values: TOWEL_COLOURS },
                { title: "Pack", values: sizes },
              ]
            : [{ title: "Size", values: sizes }],
        variants: (handle === "ashby-tea-towel"
          ? TOWEL_COLOURS.flatMap((colour) => sizes.map((size) => ({ size, colour })))
          : sizes.map((size) => ({ size, colour: null as string | null }))
        ).map(({ size, colour }, k) => {
          const j = sizes.indexOf(size);
          const code = handle
            .split("-")
            .map((w) => w.slice(0, 3).toUpperCase())
            .join("");
          return {
            title: colour ? `${colour} / ${size}` : size,
            sku: `HM-${code}-${colour ? `${colour.slice(0, 3).toUpperCase()}-` : ""}${j + 1}`,
            options: colour ? { Colour: colour, Pack: size } : { Size: size },
            manage_inventory: false,
            prices: [
              {
                amount: price + j * Math.max(4, Math.round(price * 0.25)) + (k % 2),
                currency_code: "eur",
              },
              { amount: Math.round((price + j * 4) * 0.86), currency_code: "gbp" },
            ],
          };
        }),
        sales_channels: [{ id: channel.id }],
      })),
    },
  });
  logger.info(`kesai seed: ${products.length} products`);

  // Customers.
  const { result: customers } = await createCustomersWorkflow(container).run({
    input: {
      customersData: CUSTOMERS.map(([first_name, last_name, email]) => ({
        first_name,
        last_name,
        email,
      })),
    },
  });

  // Orders: placed, paid, then some fulfilled, shipped and delivered.
  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "title", "sku", "product.title", "prices.amount", "prices.currency_code"],
  });
  const published = new Set(products.filter((p) => p.status === "published").map((p) => p.title));
  const sellable = variants.filter((v) => published.has(v.product?.title as string));
  const plan: {
    items: number[];
    stage: "placed" | "paid" | "fulfilled" | "shipped" | "delivered";
  }[] = [
    { items: [0, 7, 12], stage: "delivered" },
    { items: [3], stage: "shipped" },
    { items: [9, 9, 20], stage: "fulfilled" },
    { items: [15, 2], stage: "paid" },
    { items: [5, 18, 22, 11], stage: "delivered" },
    { items: [1], stage: "placed" },
    { items: [24, 4], stage: "paid" },
    { items: [13, 26], stage: "shipped" },
    { items: [6], stage: "placed" },
    { items: [16, 17, 8], stage: "delivered" },
  ];
  for (const [n, o] of plan.entries()) {
    const customer = customers[n % customers.length];
    const [address_1, city, postal_code, country_code] = ADDRESSES[n % ADDRESSES.length];
    const address = {
      first_name: customer.first_name as string,
      last_name: customer.last_name as string,
      address_1,
      city,
      postal_code,
      country_code,
      phone: `+44 7700 900${String(100 + n).slice(-3)}`,
    };
    const lines = o.items.map((i, k) => {
      const v = sellable[i % sellable.length];
      const eur = v.prices?.find((p) => p?.currency_code === "eur")?.amount ?? 20;
      return {
        variant_id: v.id,
        title: v.product?.title as string,
        variant_title: v.title,
        variant_sku: v.sku,
        quantity: 1 + ((n + k) % 2),
        unit_price: eur as number,
      };
    });
    try {
      const { result: order } = await createOrderWorkflow(container).run({
        input: {
          region_id: region.id,
          sales_channel_id: channel.id,
          customer_id: customer.id,
          email: customer.email,
          currency_code: "eur",
          status: "pending",
          items: lines,
          shipping_address: address,
          billing_address: address,
          shipping_methods: [
            { name: "Standard delivery", amount: 6, shipping_option_id: shipping.id },
          ],
        },
      });
      if (o.stage === "placed") continue;
      const { data: full } = await query.graph({
        entity: "order",
        fields: ["id", "total", "items.id", "items.quantity"],
        filters: { id: order.id },
      });
      const { result: pcs } = await createOrderPaymentCollectionWorkflow(container).run({
        input: { order_id: order.id, amount: Number(full[0].total) },
      });
      await markPaymentCollectionAsPaid(container).run({
        input: { order_id: order.id, payment_collection_id: pcs[0].id },
      });
      if (o.stage === "paid") continue;
      const items = (full[0].items ?? []).map((it) => ({
        id: it?.id as string,
        quantity: Number(it?.quantity),
      }));
      const { result: ful } = await createOrderFulfillmentWorkflow(container).run({
        input: { order_id: order.id, items, location_id: location.id },
      });
      if (o.stage === "fulfilled") continue;
      await createOrderShipmentWorkflow(container).run({
        input: {
          order_id: order.id,
          fulfillment_id: ful.id,
          items,
          labels: [
            {
              tracking_number: `HMX${String(482910 + n * 37)}`,
              tracking_url: "https://tracking.example/",
              label_url: "https://tracking.example/label",
            },
          ],
        },
      });
      if (o.stage === "shipped") continue;
      await markOrderFulfillmentAsDeliveredWorkflow(container).run({
        input: { orderId: order.id, fulfillmentId: ful.id },
      });
    } catch (e) {
      logger.warn(`kesai seed: order ${n + 1} stopped early: ${(e as Error).message}`);
    }
  }
  logger.info("kesai seed: Halden & Moss seeded");
}
