import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
(global as any).window = dom.window as any;
(global as any).document = dom.window.document as any;
(global as any).navigator = {
  userAgent: 'node.js',
};

Object.defineProperty(global, 'HTMLElement', {
  value: dom.window.HTMLElement,
});
