/**
 * Fictional seed for the local Documenso (database `documenso` in kesai-pg, never `kesai`).
 *
 * overlay/apply.sh copies this file (overlay/kesai-seed.ts) into the checkout as `packages/prisma/kesai-seed.ts`; up.sh
 * runs it there with `tsx`, so it uses Documenso's own Prisma client and its `seedUser` helper
 * (imported, not copied). Upstream's `prisma:seed` is not used: its users and documents carry
 * upstream's name and test domains.
 *
 * One owner, Mara Quell of Harbourline Studio (made up), on `.example` addresses. Every document
 * is the same generated one-page PDF, a made-up venue hire agreement written below with pdf-lib.
 * Recipients are made-up people on `.example` domains. All envelopes are version 2, so the new
 * envelope editor and signing page are what the capture sees.
 *
 * Re-running replaces Mara's documents (the owner is kept), so a capture that signed or sent
 * something starts from the same state again.
 */

import { PDFDocument, rgb, StandardFonts } from "@cantoo/pdf-lib";
import {
  incrementDocumentId,
  incrementTemplateId,
} from "@documenso/lib/server-only/envelope/increment-id";
import { prefixedId } from "@documenso/lib/universal/id";

import { prisma } from ".";
import {
  DocumentDataType,
  DocumentSigningOrder,
  DocumentSource,
  DocumentStatus,
  EnvelopeType,
  FieldType,
  Prisma,
  ReadStatus,
  RecipientRole,
  SendStatus,
  SigningStatus,
} from "./client";
import { seedUser } from "./seed/users";

export const OWNER = {
  name: "Mara Quell",
  email: "mara@harbourline.example",
  password: "kesai-local-only",
} as const;

const TEAM = { name: "Harbourline Studio", url: "harbourline" } as const;

/** Fixed signing tokens, so the capture can open a signing page without reading the database. */
export const TOKENS = {
  /** Jonah Bramwell on "Photography licence – Spring catalogue": one unsigned signature field. */
  signer: "kesai-sign-jonah-photo-licence",
  /** Odile Penhallow on "Mutual NDA – Copperleaf Labs", already signed: the completion page. */
  done: "kesai-done-odile-mutual-nda",
} as const;

type Person = { name: string; email: string };
const P = {
  jonah: { name: "Jonah Bramwell", email: "jonah@bramwell-events.example" },
  ines: { name: "Ines Okafor-Lind", email: "ines@saltmarsh-hall.example" },
  tess: { name: "Tess Varga", email: "tess@vargaphoto.example" },
  rui: { name: "Rui Achterberg", email: "rui@achterberg.example" },
  odile: { name: "Odile Penhallow", email: "odile@copperleaf.example" },
  sam: { name: "Sam Whitlock", email: "sam@harbourline.example" },
  nadia: { name: "Nadia Ferreira-Holm", email: "nadia@kelpworks.example" },
} satisfies Record<string, Person>;

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

async function makePdf(title: string): Promise<string> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setAuthor("Harbourline Studio");
  const page = pdf.addPage([595.28, 841.89]); // A4
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const ink = rgb(0.12, 0.12, 0.14);
  const muted = rgb(0.4, 0.4, 0.44);
  let y = 770;
  page.drawText("HARBOURLINE STUDIO", { x: 64, y, size: 10, font: bold, color: muted });
  y -= 36;
  page.drawText(title, { x: 64, y, size: 22, font: bold, color: ink });
  y -= 18;
  page.drawText("Agreement no. HS-2027-014  ·  Prepared 3 March 2027", {
    x: 64,
    y,
    size: 10,
    font: serif,
    color: muted,
  });
  const clauses: [string, string][] = [
    [
      "1. Parties",
      'This agreement is between Harbourline Studio ("the Hirer") and Saltmarsh Hall ("the Venue") for the use of the main hall and terrace.',
    ],
    [
      "2. Dates and hours",
      "The Venue is hired from 09:00 on Friday 14 May 2027 until 23:00 on Saturday 15 May 2027, including set-up and clear-down.",
    ],
    [
      "3. Fees",
      "The hire fee is 2,400.00 in the Venue’s currency, with a refundable deposit of 400.00 due on signature. The balance is due seven days before the first hire date.",
    ],
    [
      "4. Use of the venue",
      "The Hirer will keep to the agreed capacity of 120 guests, leave the terrace clear by 22:00 and return the furniture to its marked positions.",
    ],
    [
      "5. Cancellation",
      "Either party may cancel in writing up to 30 days before the first hire date. After that the deposit is kept by the Venue.",
    ],
  ];
  const wrap = (text: string, width: number, size: number) => {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (serif.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = w;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };
  y -= 40;
  for (const [head, body] of clauses) {
    page.drawText(head, { x: 64, y, size: 12, font: bold, color: ink });
    y -= 18;
    for (const l of wrap(body, 467, 11)) {
      page.drawText(l, { x: 64, y, size: 11, font: serif, color: ink });
      y -= 15;
    }
    y -= 14;
  }
  // Signature lines (fields are placed over these, in percent of the page).
  const lineY = 150;
  for (const [x, who] of [
    [64, "For the Hirer"],
    [330, "For the Venue"],
  ] as const) {
    page.drawLine({
      start: { x, y: lineY },
      end: { x: x + 200, y: lineY },
      thickness: 0.8,
      color: muted,
    });
    page.drawText(who, { x, y: lineY - 14, size: 9, font: serif, color: muted });
  }
  return Buffer.from(await pdf.save()).toString("base64");
}

type FieldSpec = {
  type: FieldType;
  x: number;
  y: number;
  w?: number;
  h?: number;
  inserted?: boolean;
  text?: string;
};
type RecipientSpec = {
  who: Person;
  role?: RecipientRole;
  order?: number;
  token?: string;
  signed?: Date;
  rejected?: string;
  opened?: boolean;
  fields?: FieldSpec[];
};
type DocSpec = {
  /** Fixed envelope id (envelope_ + 16 letters), so capture routes stay the same across seeds. */
  id: string;
  /** A template instead of a document. */
  template?: boolean;
  title: string;
  status: DocumentStatus;
  createdDaysAgo: number;
  sequential?: boolean;
  recipients: RecipientSpec[];
  completedDaysAgo?: number;
};

async function createDoc(ownerId: number, teamId: number, pdf: string, d: DocSpec) {
  const data = await prisma.documentData.create({
    data: { type: DocumentDataType.BYTES_64, data: pdf, initialData: pdf },
  });
  const meta = await prisma.documentMeta.create({
    data: {
      subject: `Please sign: ${d.title}`,
      message: "Hi, the agreement is attached for signature. Thanks, Mara",
      signingOrder: d.sequential ? DocumentSigningOrder.SEQUENTIAL : DocumentSigningOrder.PARALLEL,
    },
  });
  const secondaryId = d.template
    ? (await incrementTemplateId()).formattedTemplateId
    : (await incrementDocumentId()).formattedDocumentId;
  const created = ago(d.createdDaysAgo);
  const envelope = await prisma.envelope.create({
    data: {
      id: d.id,
      secondaryId,
      internalVersion: 2,
      signatureLevel: "SES",
      type: d.template ? EnvelopeType.TEMPLATE : EnvelopeType.DOCUMENT,
      source: d.template ? DocumentSource.TEMPLATE : DocumentSource.DOCUMENT,
      documentMetaId: meta.id,
      teamId,
      userId: ownerId,
      title: d.title,
      status: d.status,
      createdAt: created,
      completedAt: d.completedDaysAgo !== undefined ? ago(d.completedDaysAgo) : null,
      envelopeItems: {
        create: {
          id: prefixedId("envelope_item"),
          title: d.title,
          documentDataId: data.id,
          order: 1,
        },
      },
    },
    include: { envelopeItems: true },
  });
  const sent = !d.template && d.status !== DocumentStatus.DRAFT;
  for (const r of d.recipients) {
    const role = r.role ?? RecipientRole.SIGNER;
    const signingStatus = r.rejected
      ? SigningStatus.REJECTED
      : r.signed
        ? SigningStatus.SIGNED
        : SigningStatus.NOT_SIGNED;
    await prisma.recipient.create({
      data: {
        envelopeId: envelope.id,
        email: r.who.email,
        name: r.who.name,
        token: r.token ?? prefixedId("kesai"),
        role,
        signingOrder: r.order ?? null,
        sendStatus: sent ? SendStatus.SENT : SendStatus.NOT_SENT,
        sentAt: sent ? created : null,
        readStatus: r.opened || r.signed || r.rejected ? ReadStatus.OPENED : ReadStatus.NOT_OPENED,
        signingStatus,
        signedAt: r.signed ?? null,
        rejectionReason: r.rejected ?? null,
        fields: {
          create: (r.fields ?? []).map((f) => ({
            envelopeId: envelope.id,
            envelopeItemId: envelope.envelopeItems[0].id,
            type: f.type,
            page: 1,
            positionX: new Prisma.Decimal(f.x),
            positionY: new Prisma.Decimal(f.y),
            width: new Prisma.Decimal(f.w ?? 28),
            height: new Prisma.Decimal(f.h ?? 6),
            customText: f.text ?? "",
            inserted: f.inserted ?? false,
          })),
        },
      },
    });
  }
}

async function main() {
  let owner = await prisma.user.findUnique({ where: { email: OWNER.email } });
  if (!owner) {
    owner = (await seedUser({ name: OWNER.name, email: OWNER.email, password: OWNER.password }))
      .user;
  }
  const org = await prisma.organisation.findFirstOrThrow({
    where: { ownerUserId: owner.id },
    include: { teams: true },
  });
  await prisma.organisation.update({ where: { id: org.id }, data: { name: TEAM.name } });
  const team = org.teams[0];
  await prisma.team.update({ where: { id: team.id }, data: { name: TEAM.name, url: TEAM.url } });

  // Replace the documents (recipients, fields and items cascade).
  await prisma.envelope.deleteMany({ where: { userId: owner.id } });

  const sig = (x: number, more: Partial<FieldSpec> = {}): FieldSpec => ({
    type: FieldType.SIGNATURE,
    x,
    y: 76,
    ...more,
  });
  const docs: DocSpec[] = [
    {
      id: "envelope_kesaivenuexxxxxx",
      title: "Venue hire agreement – Saltmarsh Hall",
      status: DocumentStatus.DRAFT,
      createdDaysAgo: 0,
      sequential: true,
      recipients: [
        {
          who: P.jonah,
          order: 1,
          fields: [
            sig(10),
            { type: FieldType.NAME, x: 10, y: 84, h: 4 },
            { type: FieldType.DATE, x: 10, y: 89, h: 4 },
          ],
        },
        { who: P.ines, order: 2, fields: [sig(55)] },
        { who: P.sam, order: 3, role: RecipientRole.APPROVER },
        { who: P.tess, order: 4, role: RecipientRole.CC },
      ],
    },
    {
      id: "envelope_kesaiphotoxxxxxx",
      title: "Photography licence – Spring catalogue",
      status: DocumentStatus.PENDING,
      createdDaysAgo: 1,
      recipients: [
        { who: P.jonah, token: TOKENS.signer, opened: true, fields: [sig(10)] },
        { who: P.tess, signed: ago(1), fields: [sig(55, { inserted: true, text: "Tess Varga" })] },
      ],
    },
    {
      id: "envelope_kesaifreelancexx",
      title: "Freelance services contract – R. Achterberg",
      status: DocumentStatus.PENDING,
      createdDaysAgo: 3,
      sequential: true,
      recipients: [
        { who: P.rui, order: 1, fields: [sig(10)] },
        { who: P.sam, order: 2, fields: [sig(55)] },
      ],
    },
    {
      id: "envelope_kesaiworkshopxxx",
      title: "Workshop booking terms",
      status: DocumentStatus.DRAFT,
      createdDaysAgo: 4,
      recipients: [{ who: P.nadia, fields: [sig(10)] }],
    },
    {
      id: "envelope_kesaileasexxxxxx",
      title: "Studio lease renewal 2027",
      status: DocumentStatus.REJECTED,
      createdDaysAgo: 6,
      recipients: [
        {
          who: P.ines,
          rejected: "The terrace hours in clause 4 need to change first.",
          fields: [sig(55)],
        },
      ],
    },
    {
      id: "envelope_kesaindaxxxxxxxx",
      title: "Mutual NDA – Copperleaf Labs",
      status: DocumentStatus.COMPLETED,
      createdDaysAgo: 9,
      completedDaysAgo: 8,
      recipients: [
        {
          who: P.odile,
          token: TOKENS.done,
          signed: ago(8),
          fields: [sig(10, { inserted: true, text: "Odile Penhallow" })],
        },
        { who: P.sam, signed: ago(8), fields: [sig(55, { inserted: true, text: "Sam Whitlock" })] },
      ],
    },
    {
      id: "envelope_kesaiequipmentxx",
      title: "Equipment loan form – lighting kit",
      status: DocumentStatus.COMPLETED,
      createdDaysAgo: 12,
      completedDaysAgo: 11,
      recipients: [
        {
          who: P.nadia,
          signed: ago(11),
          fields: [sig(10, { inserted: true, text: "Nadia Ferreira-Holm" })],
        },
      ],
    },
    {
      id: "envelope_kesaicateringxxx",
      title: "Catering quote acceptance",
      status: DocumentStatus.PENDING,
      createdDaysAgo: 14,
      recipients: [
        { who: P.odile, opened: true, fields: [sig(10)] },
        { who: P.jonah, role: RecipientRole.VIEWER },
      ],
    },
    {
      id: "envelope_kesaitplvenuexxx",
      template: true,
      title: "Venue hire agreement (template)",
      status: DocumentStatus.DRAFT,
      createdDaysAgo: 20,
      sequential: true,
      recipients: [
        { who: { name: "Hirer", email: "hirer@harbourline.example" }, order: 1, fields: [sig(10)] },
        { who: { name: "Venue", email: "venue@harbourline.example" }, order: 2, fields: [sig(55)] },
      ],
    },
    {
      id: "envelope_kesaitplmodelxxx",
      template: true,
      title: "Model release form",
      status: DocumentStatus.DRAFT,
      createdDaysAgo: 26,
      recipients: [
        { who: { name: "Model", email: "model@harbourline.example" }, fields: [sig(10)] },
      ],
    },
    {
      id: "envelope_kesaitplsupplier",
      template: true,
      title: "Supplier onboarding pack",
      status: DocumentStatus.DRAFT,
      createdDaysAgo: 33,
      recipients: [
        { who: { name: "Supplier", email: "supplier@harbourline.example" }, fields: [sig(10)] },
        {
          who: { name: "Finance", email: "finance@harbourline.example" },
          role: RecipientRole.APPROVER,
        },
      ],
    },
  ];
  const pdf = await makePdf("Venue Hire Agreement");
  // Oldest first, so document ids rise with creation date.
  for (const d of [...docs].sort((a, b) => b.createdDaysAgo - a.createdDaysAgo)) {
    await createDoc(owner.id, team.id, pdf, d);
  }
  console.log(
    `kesai seed: ${docs.length} documents and templates for ${OWNER.email} in team /t/${TEAM.url}`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
