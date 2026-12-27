import request from 'supertest';

import { server } from './setup/bootstrap.app';

const FORWARDED_FOR = '203.0.113.7';

const countRequests = async (labels: string): Promise<number> => {
  const res = await request(server).get('/metrics').expect(200);

  return res.text
    .split('\n')
    .filter((line) => line.startsWith('http_requests_total{') && line.includes(labels))
    .reduce((sum, line) => sum + Number(line.split(' ').at(-1)), 0);
};

describe('Metrics API (e2e)', () => {
  describe('negative cases', () => {
    it.each(['/metrics', '/METRICS', '/Metrics/', '/metrics/database', '/METRICS/DATABASE', '/api/metrics/database'])(
      'returns 404 for %s when the request came through the load balancer',
      async (path) => {
        await request(server).get(path).set('X-Forwarded-For', FORWARDED_FOR).expect(404);
      },
    );

    it('does not serve the database metrics under the API prefix', async () => {
      await request(server).get('/api/metrics/database').expect(404);
    });

    it('does not count a request to an unknown path', async () => {
      const before = await countRequests('status="404"');

      await request(server).get('/api/v1/unknown-path').expect(404);

      expect(await countRequests('status="404"')).toBe(before);
      expect(await countRequests('route="*path"')).toBe(0);
    });
  });

  describe('positive cases', () => {
    it('serves the Prometheus scrape to a direct caller', async () => {
      const res = await request(server).get('/metrics').expect(200);

      expect(res.text).toContain('http_requests_total');
    });

    it('counts a request rejected by the auth guard once, with the route template', async () => {
      const labels = 'method="GET",route="/api/v1/todos/:id",status="401"';
      const before = await countRequests(labels);

      await request(server).get('/api/v1/todos/00000000-0000-0000-0000-000000000000').expect(401);

      expect(await countRequests(labels)).toBe(before + 1);
    });

    it('serves the database metrics as a bare JSON array at the root', async () => {
      const res = await request(server).get('/metrics/database').expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('does not gate API routes for requests that came through the load balancer', async () => {
      await request(server).get('/api/version').set('X-Forwarded-For', FORWARDED_FOR).expect(200);
    });
  });
});
