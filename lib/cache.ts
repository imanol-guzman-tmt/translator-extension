/**
 * Caché LRU (Least Recently Used) genérica en memoria.
 *
 * Las entradas más antiguas son expulsadas cuando se alcanza `maxSize`.
 * Se pierde al dormir el service worker — es comportamiento esperado.
 *
 * @example
 * const cache = new LRUCache<DefinitionResult>(100);
 * cache.set('hello', result);
 * const hit = cache.get('hello');
 */
export class LRUCache<V> {
  private readonly map: Map<string, V>;

  constructor(private readonly maxSize: number = 100) {
    this.map = new Map();
  }

  /**
   * Devuelve el valor asociado a `key` y lo mueve al final (más reciente).
   * Devuelve `undefined` si no existe.
   */
  get(key: string): V | undefined {
    const value = this.map.get(key);
    if (value === undefined) return undefined;

    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  /**
   * Guarda `value` bajo `key`. Si el mapa está lleno, expulsa el menos reciente.
   */
  set(key: string, value: V): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxSize) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) this.map.delete(oldestKey);
    }
    this.map.set(key, value);
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  get size(): number {
    return this.map.size;
  }
}
