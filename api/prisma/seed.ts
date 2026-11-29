import { PrismaClient, type Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const [adminHash, agentHash, customerHash] = await Promise.all(
    ['Admin@123', 'Agente@123', 'Cliente@123'].map((password) => bcrypt.hash(password, 10)),
  )

  const accounts = await prisma.$transaction(async (tx) => {
    const ensureUser = (data: Prisma.UserCreateInput) => tx.user.upsert({
      where: { email: data.email },
      create: data,
      update: {},
    })

    const admin = await ensureUser({
      name: 'Admin',
      email: 'admin@balcao.dev',
      passwordHash: adminHash,
      role: 'admin',
    })
    const agent = await ensureUser({
      name: 'Ana Atendente',
      email: 'agente@balcao.dev',
      passwordHash: agentHash,
      role: 'agent',
    })
    const customer = await ensureUser({
      name: 'Carlos Cliente',
      email: 'cliente@balcao.dev',
      passwordHash: customerHash,
      role: 'customer',
    })

    const tickets: Prisma.TicketUncheckedCreateInput[] = [
      {
        id: '32e55316-8fff-447b-8abd-620bbc951f01',
        title: 'Não consigo emitir a segunda via do boleto',
        description: 'Quando clico em segunda via aparece uma tela em branco. Preciso pagar até sexta.',
        customerId: customer.id,
      },
      {
        id: '32e55316-8fff-447b-8abd-620bbc951f02',
        title: 'Erro ao salvar o perfil',
        description: 'Ao alterar o telefone no perfil aparece a mensagem "erro inesperado".',
        status: 'in_progress',
        category: 'technical',
        priority: 'medium',
        triageStatus: 'done',
        customerId: customer.id,
        assigneeId: agent.id,
        replies: {
          create: [{ authorId: agent.id, body: 'Oi, Carlos! Já estamos olhando o problema.' }],
        },
      },
      {
        id: '32e55316-8fff-447b-8abd-620bbc951f03',
        title: 'Dúvida sobre troca de senha',
        description: 'Qual o tamanho mínimo de senha que o sistema aceita?',
        status: 'resolved',
        category: 'account',
        priority: 'low',
        triageStatus: 'done',
        customerId: customer.id,
        assigneeId: agent.id,
        replies: {
          create: [
            { authorId: agent.id, body: 'A senha precisa ter pelo menos 8 caracteres.' },
            { authorId: customer.id, body: 'Obrigado!' },
          ],
        },
      },
    ]

    for (const ticket of tickets) {
      await tx.ticket.upsert({
        where: { id: ticket.id },
        create: ticket,
        update: {},
      })
    }

    return [admin.email, agent.email, customer.email]
  })

  console.log(`seed ok: ${accounts.join(', ')}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
