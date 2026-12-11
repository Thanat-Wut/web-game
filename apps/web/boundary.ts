export function browserBoundary(source: string) {
  if (/^(?:pg(?:$|\/)|node:|@colyseus\/(?:core|ws-transport))|(?:^|\/)server\//.test(source.replaceAll('\\','/'))) {
    throw new Error('Server-only import in browser bundle')
  }
}
