import { DotLoading } from "antd-mobile";
import { useEffect, useRef, useState } from "react";

/**
 * 滚到底加载下一页。
 * 不用 antd-mobile InfiniteScroll：实际滚动容器是 `.mobile-shell__content`，
 * 内容未撑满时它的 getScrollParent 会落到 window，viewport-lock 下永远不触发。
 */
export function MobileLoadMore({
  hasMore,
  loadMore,
  listLength = 0,
}: {
  hasMore: boolean;
  loadMore: () => Promise<void>;
  listLength?: number;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingLock = useRef(false);
  const loadMoreRef = useRef(loadMore);
  const hasMoreRef = useRef(hasMore);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  loadMoreRef.current = loadMore;
  hasMoreRef.current = hasMore;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const root =
      document.querySelector<HTMLElement>(".mobile-shell__content") ??
      document.querySelector<HTMLElement>(".console-main-content");

    const run = async () => {
      if (loadingLock.current || !hasMoreRef.current) return;
      loadingLock.current = true;
      setLoading(true);
      setFailed(false);
      try {
        await loadMoreRef.current();
      } catch {
        setFailed(true);
      } finally {
        loadingLock.current = false;
        setLoading(false);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void run();
      },
      { root, rootMargin: "0px 0px 240px 0px", threshold: 0 },
    );

    io.observe(sentinel);
    return () => io.disconnect();
  }, [hasMore, listLength]);

  const retry = () => {
    setFailed(false);
    void (async () => {
      if (loadingLock.current) return;
      loadingLock.current = true;
      setLoading(true);
      try {
        await loadMoreRef.current();
      } catch {
        setFailed(true);
      } finally {
        loadingLock.current = false;
        setLoading(false);
      }
    })();
  };

  return (
    <div ref={sentinelRef} className="m-list-more">
      {failed ? (
        <button type="button" className="m-list-more-retry" onClick={retry}>
          加载失败，点击重试
        </button>
      ) : !hasMore ? (
        "没有更多了"
      ) : loading ? (
        <>
          <DotLoading color="currentColor" />
          加载中
        </>
      ) : (
        "上拉加载更多"
      )}
    </div>
  );
}
