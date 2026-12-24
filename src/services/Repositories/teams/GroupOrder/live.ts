import { GroupOrder } from 'src/datatypes'
import { createStorage } from 'src/utils/storage'
import type { GroupOrderRepository } from '.'

export const GroupOrderRepositoryLive: GroupOrderRepository = createStorage({
  key: 'core/groupOrder',
  schema: GroupOrder.GroupOrder,
})
