import { router } from "../router";

class Scroller {
	list: Map<string, ((top: number) => void)[]> = new Map();

	// 触发滚动
	emit(top: number) {
		const cbs = this.list.get(router.path()) ?? [];
		cbs.forEach((cb) => {
			cb(top);
		});
	}

	// 监听页面滚动
	on(callback: (top: number) => void) {
		this.subscribe(callback);
	}

	subscribe(callback: (top: number) => void): () => void {
		const path = router.path();
		const cbs = this.list.get(path) ?? [];
		cbs.push(callback);
		this.list.set(path, cbs);
		return () => this.remove(callback, path);
	}

	// 取消监听页面滚动
	off = (callback: (top: number) => void) => {
		this.remove(callback, router.path());
	};

	private remove(callback: (top: number) => void, path: string) {
		const cbs = this.list.get(path) ?? [];
		this.list.set(
			path,
			cbs.filter((cb) => cb != callback)
		);
	}
}

export const scroller = new Scroller();
