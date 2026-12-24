export const asyncStorageData = new Map<string, string>()

const AsyncStorage = {
  getItem: async (key: string) => asyncStorageData.get(key) ?? null,
  setItem: async (key: string, value: string) =>
    void asyncStorageData.set(key, value),
  removeItem: async (key: string) => void asyncStorageData.delete(key),
}

export default AsyncStorage
