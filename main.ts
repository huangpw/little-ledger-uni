import { createSSRApp } from 'vue';
import App from './App.uvue';
// #ifndef APP
import { scroller } from './.cool/scroller';
// #endif

export function createApp() {
  const context = { app: createSSRApp(App) };
  // #ifndef APP
  context.app.mixin({
    onPageScroll(event: OnPageScrollOptions) {
      scroller.emit(event.scrollTop);
    }
  });
  // #endif
  return context;
}
