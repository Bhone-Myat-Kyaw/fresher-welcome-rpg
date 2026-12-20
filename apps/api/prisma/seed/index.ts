import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.js";

export const SEED_EVENT_ID = "11111111-1111-4111-8111-111111111111";

export const SEED_IDS = {
  event: SEED_EVENT_ID,
  items: {
    rustyKey: "22222222-2222-4222-8222-222222222201",
    campusCoffee: "22222222-2222-4222-8222-222222222202",
    freshersScroll: "22222222-2222-4222-8222-222222222203",
    goldenBadge: "22222222-2222-4222-8222-222222222204",
    freshersStamp: "22222222-2222-4222-8222-222222222221",
    ancientCompass: "22222222-2222-4222-8222-222222222222",
  },
  spawns: {
    rustyKey: "33333333-3333-4333-8333-333333333301",
    campusCoffee: "33333333-3333-4333-8333-333333333302",
    freshersScroll: "33333333-3333-4333-8333-333333333303",
    goldenBadge: "33333333-3333-4333-8333-333333333304",
    freshersStamp: "33333333-3333-4333-8333-333333333331",
    ancientCompass: "33333333-3333-4333-8333-333333333332",
  },
  bosses: {
    deanOfDeadlines: "44444444-4444-4444-8444-444444444441",
    deanOfFinals: "44444444-4444-4444-8444-444444444401",
  },
} as const;

const EVENT_NAME = "Freshers Welcome 2026 — Campus Quest";

type SeedClient = Pick<
  PrismaClient,
  "event" | "itemDefinition" | "itemSpawn" | "boss"
>;

export const seedDatabase = async (prisma: SeedClient): Promise<void> => {
  const now = new Date();
  const endsAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  await prisma.event.upsert({
    where: { id: SEED_IDS.event },
    update: {
      name: EVENT_NAME,
      status: "ACTIVE",
      endsAt,
    },
    create: {
      id: SEED_IDS.event,
      name: EVENT_NAME,
      startsAt: now,
      endsAt,
      status: "ACTIVE",
    },
  });

  const itemDefinitions = [
    {
      id: SEED_IDS.items.rustyKey,
      name: "Old Storage Key",
      description: "A tarnished brass key dropped near the welcome path.",
      iconKey: "rusty-key",
      itemType: "NORMAL",
      points: 50,
    },
    {
      id: SEED_IDS.items.campusCoffee,
      name: "Senior's Iced Coffee",
      description: "Still cold! Restores a fresher's morale.",
      iconKey: "campus-coffee",
      itemType: "NORMAL",
      points: 75,
    },
    {
      id: SEED_IDS.items.freshersScroll,
      name: "Lost Orientation Map",
      description: "Hand-drawn notes pointing to secret campus shortcuts.",
      iconKey: "freshers-scroll",
      itemType: "NORMAL",
      points: 100,
    },
    {
      id: SEED_IDS.items.goldenBadge,
      name: "Founder's Golden Crest",
      description:
        "A one-of-a-kind global artifact claimed by the fastest explorer!",
      iconKey: "golden-badge",
      itemType: "ARTIFACT",
      points: 500,
    },
    {
      id: SEED_IDS.items.freshersStamp,
      name: "Freshers Stamp",
      description:
        "An official orientation stamp hidden near the campus entrance.",
      iconKey: "freshers-stamp",
      itemType: "NORMAL",
      points: 50,
    },
    {
      id: SEED_IDS.items.ancientCompass,
      name: "Ancient Campus Compass",
      description: "A one-of-a-kind relic humming with old university energy.",
      iconKey: "ancient-compass",
      itemType: "ARTIFACT",
      points: 250,
    },
  ] as const;

  for (const definition of itemDefinitions) {
    const { id, ...fields } = definition;
    await prisma.itemDefinition.upsert({
      where: { id },
      update: fields,
      create: { id, ...fields },
    });
  }

  const itemSpawns = [
    {
      id: SEED_IDS.spawns.rustyKey,
      eventId: SEED_IDS.event,
      itemDefinitionId: SEED_IDS.items.rustyKey,
      mapKey: "beginning-fields",
      x: 344,
      y: 248,
      hint: "Something metallic glints in the grass nearby...",
      isActive: true,
    },
    {
      id: SEED_IDS.spawns.campusCoffee,
      eventId: SEED_IDS.event,
      itemDefinitionId: SEED_IDS.items.campusCoffee,
      mapKey: "beginning-fields",
      x: 216,
      y: 296,
      hint: "You smell roasted coffee beans near the path...",
      isActive: true,
    },
    {
      id: SEED_IDS.spawns.freshersScroll,
      eventId: SEED_IDS.event,
      itemDefinitionId: SEED_IDS.items.freshersScroll,
      mapKey: "beginning-fields",
      x: 424,
      y: 360,
      hint: "A corner of parchment pokes out from the dirt...",
      isActive: true,
    },
    {
      id: SEED_IDS.spawns.goldenBadge,
      eventId: SEED_IDS.event,
      itemDefinitionId: SEED_IDS.items.goldenBadge,
      mapKey: "beginning-fields",
      x: 312,
      y: 136,
      hint: "A golden aura pulses faintly on the ground!",
      isActive: true,
    },
    {
      id: SEED_IDS.spawns.freshersStamp,
      eventId: SEED_IDS.event,
      itemDefinitionId: SEED_IDS.items.freshersStamp,
      mapKey: "beginning-fields",
      x: 248,
      y: 312,
      hint: "Something is glinting behind the wooden barrel...",
      isActive: true,
    },
    {
      id: SEED_IDS.spawns.ancientCompass,
      eventId: SEED_IDS.event,
      itemDefinitionId: SEED_IDS.items.ancientCompass,
      mapKey: "beginning-fields",
      x: 504,
      y: 136,
      hint: "A strange hum echoes near the ancient rock...",
      isActive: true,
    },
  ] as const;

  for (const spawn of itemSpawns) {
    const { id, ...fields } = spawn;
    await prisma.itemSpawn.upsert({
      where: { id },
      update: fields,
      create: { id, ...fields },
    });
  }

  const bosses = [
    {
      id: SEED_IDS.bosses.deanOfDeadlines,
      eventId: SEED_IDS.event,
      name: "Dean of Deadlines",
      minimumScore: 50,
      minimumArtifactCount: 0,
      rewardPoints: 500,
    },
    {
      id: SEED_IDS.bosses.deanOfFinals,
      eventId: SEED_IDS.event,
      name: "Dean of Finals",
      minimumScore: 200,
      minimumArtifactCount: 0,
      rewardPoints: 500,
    },
  ] as const;

  for (const boss of bosses) {
    const { id, ...fields } = boss;
    await prisma.boss.upsert({
      where: { id },
      update: fields,
      create: { id, ...fields },
    });
  }
};

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run the seed");
  }

  const adapter = new PrismaPg({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  try {
    await seedDatabase(prisma);
    console.log(`Seed completed for event ${SEED_IDS.event}`);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
}
