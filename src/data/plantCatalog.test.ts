import test from 'node:test';
import assert from 'node:assert/strict';
import { getPlantCatalog, TOTAL_CATALOG_TARGET } from './plantCatalog';
import { DEFAULT_FILTER_STATE, filterAndSortPlants, paginatePlants } from './plantFilters';

const catalog = getPlantCatalog();

test('catalog generates exact 5,000 unique rare species', () => {
  assert.equal(catalog.length, TOTAL_CATALOG_TARGET);
  const ids = new Set(catalog.map((p) => p.id));
  const names = new Set(catalog.map((p) => p.scientificName.toLowerCase()));
  assert.equal(ids.size, TOTAL_CATALOG_TARGET);
  assert.equal(names.size, TOTAL_CATALOG_TARGET);
});

test('every species contains complete scientific classification and care instructions', () => {
  for (const p of catalog) {
    assert.ok(p.taxonomy.kingdom.length > 0);
    assert.ok(p.taxonomy.order.length > 0);
    assert.ok(p.taxonomy.family.length > 0);
    assert.ok(p.taxonomy.genus.length > 0);
    assert.ok(p.taxonomy.species.length > 0);
    assert.ok(p.care.light.length > 0);
    assert.ok(p.care.water.length > 0);
    assert.ok(p.care.soilMix.length > 0);
    assert.ok(p.care.humidityPercent.length > 0);
    assert.ok(p.morphology.type.length > 0);
  }
});

test('search narrows catalog accurately across genus and common name', () => {
  const nepenthes = filterAndSortPlants(
    catalog,
    { ...DEFAULT_FILTER_STATE, query: 'Nepenthes' },
    new Set(),
  );
  assert.ok(nepenthes.length > 100);
  assert.equal(nepenthes[0].scientificName, 'Nepenthes rajah');

  const ghost = filterAndSortPlants(
    catalog,
    { ...DEFAULT_FILTER_STATE, query: 'Ghost Orchid' },
    new Set(),
  );
  assert.ok(ghost.some((p) => p.id === 'dendrophylax-lindenii'));
});

test('multi-facet conservation and group filters compose accurately', () => {
  const crOrchids = filterAndSortPlants(
    catalog,
    { ...DEFAULT_FILTER_STATE, group: 'Orchids', status: 'CR' },
    new Set(),
  );
  assert.ok(crOrchids.length > 0);
  for (const p of crOrchids) {
    assert.equal(p.group, 'Orchids');
    assert.equal(p.conservationStatus, 'CR');
  }
});

test('saved filter returns only bookmarked species', () => {
  const saved = new Set(['nepenthes-rajah', 'monstera-obliqua-peru']);
  const results = filterAndSortPlants(
    catalog,
    { ...DEFAULT_FILTER_STATE, savedOnly: true },
    saved,
  );
  assert.equal(results.length, 2);
});

test('pagination bounds page safely and slices expected items', () => {
  const page1 = paginatePlants(catalog, 1, 50);
  assert.equal(page1.items.length, 50);
  assert.equal(page1.totalPages, 100);
  assert.equal(page1.currentPage, 1);

  const clamped = paginatePlants(catalog, 999, 50);
  assert.equal(clamped.currentPage, 100);
});
