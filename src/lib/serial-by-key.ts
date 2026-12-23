// 같은 키의 비동기 일을 하나씩 차례로 한다(다른 키끼리는 서로 기다리지 않는다). 하트가 항목 id를 키로 쓴다.
// Next는 한 탭의 서버 액션을 차례로 보내지만, 화면을 옮기면 앞 액션의 답을 기다리지 않고 다음 것을 보낸다
// (node_modules/next/dist/client/components/app-router-instance.js dispatchAction의 discarded). 그러면 찜→빼기가
// 서버에 거꾸로 닿아, 화면은 빈 하트인데 실제로는 저장돼 있을 수 있다

export function serialByKey() {
  const tails = new Map<string, Promise<unknown>>();
  return <T>(key: string, task: () => Promise<T>): Promise<T> => {
    // 앞의 일이 실패해도 다음 일은 한다
    const run = (tails.get(key) ?? Promise.resolve()).then(task, task);
    tails.set(key, run);
    const forget = () => {
      if (tails.get(key) === run) tails.delete(key);
    };
    run.then(forget, forget);
    return run;
  };
}
