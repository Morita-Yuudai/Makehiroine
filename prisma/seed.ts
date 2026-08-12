import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const initialStages = [
  {
    key: "after_school_building",
    name: "放課後・校舎",
    description: "授業が終わった後の静かな校舎。夕日が廊下を橙色に染める。",
    sortOrder: 0
  },
  {
    key: "behind_gym",
    name: "体育館裏",
    description: "人通りの少ない体育館裏。呼び出し話や込み入った話に使われがちな場所。",
    sortOrder: 1
  }
];

async function main() {
  for (const stage of initialStages) {
    await prisma.stage.upsert({
      where: { key: stage.key },
      update: {
        name: stage.name,
        description: stage.description,
        sortOrder: stage.sortOrder
      },
      create: stage
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
