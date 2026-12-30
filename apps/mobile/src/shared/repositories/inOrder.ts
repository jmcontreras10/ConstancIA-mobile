/** Makes each write wait for the one before, so two quick changes never overwrite each other. */
export function createQueue() {
  let lastWrite: Promise<unknown> = Promise.resolve();

  return function inOrder<T>(write: () => Promise<T>): Promise<T> {
    const result = lastWrite.then(write);
    lastWrite = result.catch(() => {});
    return result;
  };
}
