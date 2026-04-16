import assert from 'assert';
import http from 'http';
import express from 'express';
import { db } from '../server/db';
import { briefElements } from '../shared/schema';
import { eq } from 'drizzle-orm';
import { DatabaseStorage } from '../server/storage';
import {
  computeStableKey,
  checkPreUploadDuplicate,
  addPreviewToStack,
  type PreviewImageData
} from '../server/previewStack';

const storage = new DatabaseStorage();

async function findTestElement(): Promise<number> {
  const elements = await db.select({ id: briefElements.id })
    .from(briefElements)
    .limit(1);
  assert(elements.length > 0, 'Need at least one brief_element in DB to run tests');
  return elements[0].id;
}

async function getElementState(elementId: number) {
  const [el] = await db.select({
    generatedImages: briefElements.generatedImages,
    imageData: briefElements.imageData
  })
    .from(briefElements)
    .where(eq(briefElements.id, elementId))
    .limit(1);

  const images: string[] = Array.isArray(el?.generatedImages) ? el.generatedImages as string[] : [];
  const data: PreviewImageData[] = Array.isArray(el?.imageData) ? el.imageData as PreviewImageData[] : [];
  return { images, data };
}

async function atomicCleanup(elementId: number, filterFn: (url: string) => boolean, dataFilterFn: (d: PreviewImageData) => boolean) {
  await db.transaction(async (tx) => {
    const locked = await tx.select()
      .from(briefElements)
      .where(eq(briefElements.id, elementId))
      .for('update')
      .limit(1);
    if (locked.length === 0) return;
    const currentImages = Array.isArray(locked[0].generatedImages) ? locked[0].generatedImages as string[] : [];
    const currentData = Array.isArray(locked[0].imageData) ? locked[0].imageData as PreviewImageData[] : [];
    await tx.update(briefElements)
      .set({
        generatedImages: currentImages.filter(filterFn),
        imageData: currentData.filter(dataFilterFn),
        updatedAt: new Date()
      })
      .where(eq(briefElements.id, elementId));
  });
}

function makePreviewImageData(elementId: number, url: string, title: string, stableKey: string | null): PreviewImageData {
  const ts = Date.now();
  return {
    id: `test-preview-${ts}-${Math.random().toString(36).substr(2, 6)}`,
    url,
    filename: `test_${elementId}_${ts}.png`,
    timestamp: ts,
    source: 'idea-preview',
    title,
    size: 1024,
    ...(stableKey ? { stableKey } : {})
  };
}

function postJSON(port: number, path: string, body: object): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
    }, (res) => {
      let chunks = '';
      res.on('data', c => chunks += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode!, body: JSON.parse(chunks) }); }
        catch { resolve({ status: res.statusCode!, body: chunks }); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function createTestServer(): { app: express.Express; close: () => void; port: number; server: http.Server } {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.post('/api/brief-elements/:elementId/add-preview-to-stack', async (req, res) => {
    try {
      const elementId = parseInt(req.params.elementId);
      const { title, mockImageUrl } = req.body;

      const stableKey = computeStableKey(title);

      if (stableKey) {
        const preCheck = await checkPreUploadDuplicate(elementId, stableKey);
        if (preCheck.isDuplicate) {
          return res.json({
            success: true,
            duplicate: true,
            imageUrl: preCheck.existingUrl,
            totalImages: preCheck.totalImages
          });
        }
      }

      const imageUrl = mockImageUrl || `https://mock-s3.example.com/${Date.now()}_${Math.random().toString(36).substr(2, 8)}.png`;
      const timestamp = Date.now();
      const imageDataObject: PreviewImageData = {
        id: `preview-${timestamp}-${Math.random().toString(36).substr(2, 6)}`,
        url: imageUrl,
        filename: `preview_${elementId}_${timestamp}.png`,
        timestamp,
        source: 'idea-preview',
        title: title || 'Creative idea preview',
        size: 1024,
        ...(stableKey ? { stableKey } : {})
      };

      const result = await addPreviewToStack(elementId, imageUrl, imageDataObject, stableKey);

      res.json({
        success: true,
        duplicate: result.duplicate,
        imageUrl: result.imageUrl,
        totalImages: result.totalImages
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  });

  const server = app.listen(0);
  const addr = server.address() as { port: number };
  return { app, close: () => server.close(), port: addr.port, server };
}

async function test_addImageToElement_concurrency() {
  console.log('\n--- addImageToElement: 5 parallel writes, all persist ---');
  const elementId = await findTestElement();
  const before = await getElementState(elementId);

  const PARALLEL = 5;
  const urls = Array.from({ length: PARALLEL }, (_, i) =>
    `https://test-concurrency.example.com/img_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 8)}.png`
  );

  const results = await Promise.allSettled(
    urls.map(url => storage.addImageToElement(elementId, url))
  );

  const succeeded = results.filter(r => r.status === 'fulfilled').length;
  assert.strictEqual(succeeded, PARALLEL, `Expected ${PARALLEL} successes, got ${succeeded}`);

  const after = await getElementState(elementId);
  assert.strictEqual(after.images.length, before.images.length + PARALLEL,
    `Expected ${before.images.length + PARALLEL} generatedImages, got ${after.images.length}`);
  assert.strictEqual(after.data.length, before.data.length + PARALLEL,
    `Expected ${before.data.length + PARALLEL} imageData, got ${after.data.length}`);

  for (const url of urls) {
    assert(after.images.includes(url), `Missing URL in generatedImages: ${url}`);
  }

  const urlSet = new Set(urls);
  await atomicCleanup(elementId, u => !urlSet.has(u), d => !urlSet.has(d.url));
  console.log('PASS');
}

async function test_addImageToElement_dedup() {
  console.log('\n--- addImageToElement: duplicate URL rejected ---');
  const elementId = await findTestElement();
  const before = await getElementState(elementId);
  const dupeUrl = `https://test-dupe.example.com/same_${Date.now()}.png`;

  await storage.addImageToElement(elementId, dupeUrl);
  const afterFirst = await getElementState(elementId);
  assert.strictEqual(afterFirst.images.length, before.images.length + 1);

  await storage.addImageToElement(elementId, dupeUrl);
  const afterSecond = await getElementState(elementId);
  assert.strictEqual(afterSecond.images.length, afterFirst.images.length, 'Duplicate rejected');

  await atomicCleanup(elementId, u => u !== dupeUrl, d => d.url !== dupeUrl);
  console.log('PASS');
}

async function test_computeStableKey() {
  console.log('\n--- computeStableKey: normalization ---');
  assert.strictEqual(computeStableKey('My Idea'), 'idea-preview:my idea');
  assert.strictEqual(computeStableKey('  Spaced Title  '), 'idea-preview:spaced title');
  assert.strictEqual(computeStableKey(undefined), null);
  assert.strictEqual(computeStableKey(''), null);
  console.log('PASS');
}

async function test_addPreviewToStack_stableKey_dedup() {
  console.log('\n--- addPreviewToStack: stable key blocks same-title re-save ---');
  const elementId = await findTestElement();
  const title = `StableKeyDedup ${Date.now()}`;
  const stableKey = computeStableKey(title)!;
  const before = await getElementState(elementId);

  const url1 = `https://test-stable-1.example.com/${Date.now()}_a.png`;
  const data1 = makePreviewImageData(elementId, url1, title, stableKey);
  const result1 = await addPreviewToStack(elementId, url1, data1, stableKey);
  assert.strictEqual(result1.duplicate, false);

  const url2 = `https://test-stable-2.example.com/${Date.now()}_b.png`;
  const data2 = makePreviewImageData(elementId, url2, title, stableKey);
  const result2 = await addPreviewToStack(elementId, url2, data2, stableKey);
  assert.strictEqual(result2.duplicate, true);
  assert.strictEqual(result2.imageUrl, url1, 'Should return existing URL');

  const after = await getElementState(elementId);
  assert.strictEqual(after.images.length, before.images.length + 1);

  await atomicCleanup(elementId, u => u !== url1 && u !== url2, d => d.stableKey !== stableKey);
  console.log('PASS');
}

async function test_addPreviewToStack_concurrent_different_titles() {
  console.log('\n--- addPreviewToStack: 5 parallel saves with different titles all persist ---');
  const elementId = await findTestElement();
  const before = await getElementState(elementId);
  const PARALLEL = 5;

  const entries = Array.from({ length: PARALLEL }, (_, i) => {
    const title = `Concurrent Idea ${i} ${Date.now()}`;
    const stableKey = computeStableKey(title)!;
    const url = `https://test-concurrent.example.com/${Date.now()}_${i}.png`;
    return { title, stableKey, url, data: makePreviewImageData(elementId, url, title, stableKey) };
  });

  const results = await Promise.allSettled(
    entries.map(e => addPreviewToStack(elementId, e.url, e.data, e.stableKey))
  );

  const succeeded = results.filter(r => r.status === 'fulfilled').length;
  assert.strictEqual(succeeded, PARALLEL);

  const after = await getElementState(elementId);
  assert.strictEqual(after.images.length, before.images.length + PARALLEL);

  const testUrls = new Set(entries.map(e => e.url));
  const testKeys = new Set(entries.map(e => e.stableKey));
  await atomicCleanup(elementId, u => !testUrls.has(u), d => !testKeys.has(d.stableKey));
  console.log('PASS');
}

async function test_endpoint_concurrent_posts() {
  console.log('\n--- HTTP endpoint: 5 parallel POSTs with different titles, all persist ---');
  const elementId = await findTestElement();
  const before = await getElementState(elementId);
  const { close, port } = createTestServer();

  try {
    const PARALLEL = 5;
    const titles = Array.from({ length: PARALLEL }, (_, i) => `HTTP Test ${i} ${Date.now()}`);

    const results = await Promise.allSettled(
      titles.map(title =>
        postJSON(port, `/api/brief-elements/${elementId}/add-preview-to-stack`, { title })
      )
    );

    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    assert.strictEqual(succeeded, PARALLEL, 'All HTTP requests should succeed');

    for (const r of results) {
      if (r.status === 'fulfilled') {
        assert.strictEqual(r.value.status, 200, `HTTP status should be 200, got ${r.value.status}`);
        assert.strictEqual(r.value.body.success, true);
        assert.strictEqual(r.value.body.duplicate, false, 'Different titles should not be duplicates');
        assert(r.value.body.imageUrl, 'Should have imageUrl');
        assert(typeof r.value.body.totalImages === 'number', 'Should have totalImages');
      }
    }

    const after = await getElementState(elementId);
    assert.strictEqual(after.images.length, before.images.length + PARALLEL,
      `All ${PARALLEL} images should persist via HTTP endpoint`);

    const stableKeys = new Set(titles.map(t => computeStableKey(t)));
    await atomicCleanup(elementId,
      u => !after.data.some(d => stableKeys.has(d.stableKey) && d.url === u),
      d => !stableKeys.has(d.stableKey)
    );
  } finally {
    close();
  }
  console.log('PASS');
}

async function test_endpoint_duplicate_detection() {
  console.log('\n--- HTTP endpoint: same title returns duplicate on second POST ---');
  const elementId = await findTestElement();
  const { close, port } = createTestServer();

  try {
    const title = `HTTP Dedup Test ${Date.now()}`;
    const stableKey = computeStableKey(title)!;

    const first = await postJSON(port, `/api/brief-elements/${elementId}/add-preview-to-stack`, { title });
    assert.strictEqual(first.status, 200);
    assert.strictEqual(first.body.duplicate, false, 'First POST should not be duplicate');
    const firstUrl = first.body.imageUrl;

    const second = await postJSON(port, `/api/brief-elements/${elementId}/add-preview-to-stack`, { title });
    assert.strictEqual(second.status, 200);
    assert.strictEqual(second.body.duplicate, true, 'Second POST with same title should be duplicate');
    assert.strictEqual(second.body.imageUrl, firstUrl, 'Duplicate should return first URL');

    await atomicCleanup(elementId,
      u => u !== firstUrl,
      d => d.stableKey !== stableKey
    );
  } finally {
    close();
  }
  console.log('PASS');
}

async function test_endpoint_parallel_same_title() {
  console.log('\n--- HTTP endpoint: 3 parallel POSTs with same title, only 1 persists ---');
  const elementId = await findTestElement();
  const before = await getElementState(elementId);
  const { close, port } = createTestServer();

  try {
    const title = `HTTP Same Title ${Date.now()}`;
    const stableKey = computeStableKey(title)!;
    const PARALLEL = 3;

    const results = await Promise.allSettled(
      Array.from({ length: PARALLEL }, () =>
        postJSON(port, `/api/brief-elements/${elementId}/add-preview-to-stack`, { title })
      )
    );

    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    assert.strictEqual(succeeded, PARALLEL, 'All HTTP requests should complete');

    const bodies = (results as PromiseFulfilledResult<{ status: number; body: any }>[]).map(r => r.value.body);
    const nonDupes = bodies.filter(b => b.duplicate === false);
    const dupes = bodies.filter(b => b.duplicate === true);
    assert.strictEqual(nonDupes.length, 1, `Exactly 1 should be non-duplicate, got ${nonDupes.length}`);
    assert(dupes.length >= 1, 'Remaining should be duplicates');

    const after = await getElementState(elementId);
    assert.strictEqual(after.images.length, before.images.length + 1,
      'Only 1 image should be added despite parallel same-title POSTs');

    const addedUrls = new Set(bodies.map((b: any) => b.imageUrl));
    await atomicCleanup(elementId,
      u => !addedUrls.has(u),
      d => d.stableKey !== stableKey
    );
  } finally {
    close();
  }
  console.log('PASS');
}

async function runAllTests() {
  console.log('Image Save Concurrency & Dedup Tests');
  console.log('====================================');

  await test_addImageToElement_concurrency();
  await test_addImageToElement_dedup();
  await test_computeStableKey();
  await test_addPreviewToStack_stableKey_dedup();
  await test_addPreviewToStack_concurrent_different_titles();
  await test_endpoint_concurrent_posts();
  await test_endpoint_duplicate_detection();
  await test_endpoint_parallel_same_title();

  console.log('\n====================================');
  console.log('All tests passed');
  process.exit(0);
}

runAllTests().catch(err => {
  console.error('\nTEST FAILURE:', err.message);
  process.exit(1);
});
