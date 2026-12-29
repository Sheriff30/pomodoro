/** A page in the back is slowed to a tick a minute. A worker isn't, so it keeps the time and wakes the page. */
let timer: ReturnType<typeof setTimeout> | undefined;
self.onmessage = ({ data }: MessageEvent<number | null>) => {
  clearTimeout(timer);
  if (data !== null) timer = setTimeout(() => self.postMessage('now'), data);
};
