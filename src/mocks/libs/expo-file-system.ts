/** Content of the fake device storage, directories are stored as `null` */
export const expoFiles = new Map<string, Uint8Array | null>()

export class File {
  constructor(readonly uri: string) {}
  get exists() {
    return expoFiles.get(this.uri) instanceof Uint8Array
  }
  get size() {
    return expoFiles.get(this.uri)?.length ?? 0
  }
  async bytes() {
    const data = expoFiles.get(this.uri)
    if (!data) throw new Error('File not found: ' + this.uri)
    return data
  }
  async copy(to: File) {
    expoFiles.set(to.uri, await this.bytes())
  }
  write(data: Uint8Array) {
    expoFiles.set(this.uri, data)
  }
  delete() {
    if (!expoFiles.delete(this.uri)) {
      throw new Error('File not found: ' + this.uri)
    }
  }
}

export class Directory {
  constructor(readonly uri: string) {}
  get exists() {
    return expoFiles.get(this.uri) === null
  }
  get size() {
    return null
  }
  create(_options: { intermediates?: boolean; idempotent?: boolean }) {
    expoFiles.set(this.uri, null)
  }
}

export const Paths = {
  document: { uri: 'file:///document' },
  cache: { uri: 'file:///cache' },
}
