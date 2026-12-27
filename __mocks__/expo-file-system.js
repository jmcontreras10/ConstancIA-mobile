/** The part of expo-file-system that the app uses, with the files in memory. */
const files = new Set();

const join = (parts) =>
  parts.map((part) => (typeof part === 'string' ? part : part.uri).replace(/\/$/, '')).join('/');

class Directory {
  constructor(...parts) {
    this.uri = join(parts);
  }
  create() {}
}

class File {
  constructor(...parts) {
    this.uri = join(parts);
  }
  get extension() {
    return /\.\w+$/.exec(this.uri)?.[0] ?? '';
  }
  async move(destination) {
    this.delete();
    files.add(destination.uri);
  }
  delete() {
    if (!files.delete(this.uri)) throw new Error('There is no such file');
  }
}

module.exports = {
  Directory,
  File,
  Paths: { document: new Directory('file:///documents') },
  /** Only for tests: every file there is. */
  files,
};
