import { Test, TestingModule } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('FixMe API (e2e, mock AI)', () => {
  let app: NestExpressApplication;

  beforeEach(async () => {
    process.env.AI_MOCK = 'true';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  it('GET /health', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok', model: 'mock' });
  });

  it('POST /chat vraća strukturisan odgovor', async () => {
    const res = await request(app.getHttpServer())
      .post('/chat')
      .send({
        profile: { ageGroup: 'PREKO_60', repairExperience: 'POCETNIK', techLiteracy: 'NISKA' },
        messages: [{ role: 'user', content: 'Ne radi mi internet' }],
      })
      .expect(200);
    expect(res.body.status).toBe('NEED_INFO');
  });

  it('POST /chat odbija neispravan zahtev', () => {
    return request(app.getHttpServer()).post('/chat').send({ messages: [] }).expect(400);
  });

  it('POST /devices/scan čita sliku (mock) i prima veliku sliku', async () => {
    const res = await request(app.getHttpServer())
      .post('/devices/scan')
      .send({ image: { base64: 'A'.repeat(600_000), mediaType: 'image/jpeg' } })
      .expect(200);
    expect(res.body).toMatchObject({ found: true, brand: 'Gorenje' });
  });

  it('POST /devices/scan odbija zahtev bez slike i bez QR teksta', () => {
    return request(app.getHttpServer()).post('/devices/scan').send({}).expect(400);
  });

  it('POST /maintenance/templates vraća održavanja iz uputstva', async () => {
    const res = await request(app.getHttpServer())
      .post('/maintenance/templates')
      .send({ category: 'VES_MASINA', brand: 'gorenje' })
      .expect(200);
    expect(res.body.templates.map((t: { task: string }) => t.task)).toContain('Čišćenje filtera pumpe');
    expect(res.body.sources.length).toBeGreaterThan(0);
  });

  it('POST /repairs/summary vraća sažetak (mock)', async () => {
    const res = await request(app.getHttpServer())
      .post('/repairs/summary')
      .send({
        profile: { ageGroup: 'PREKO_60', repairExperience: 'POCETNIK', techLiteracy: 'NISKA' },
        messages: [
          { role: 'user', content: 'Slavina kaplje' },
          { role: 'assistant', content: 'Zamenite gumicu.' },
        ],
      })
      .expect(200);
    expect(res.body.steps.length).toBeGreaterThan(0);
  });

  it('sa SUPABASE_URL: /chat traži prijavu, a /health ostaje javan', async () => {
    await app.close();
    process.env.SUPABASE_URL = 'https://test.supabase.co';
    try {
      const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
      app = moduleFixture.createNestApplication<NestExpressApplication>();
      configureApp(app);
      await app.init();

      await request(app.getHttpServer()).get('/health').expect(200);
      await request(app.getHttpServer())
        .post('/chat')
        .send({ profile: { ageGroup: 'PREKO_60', repairExperience: 'POCETNIK', techLiteracy: 'NISKA' }, messages: [] })
        .expect(401);
      await request(app.getHttpServer())
        .post('/chat')
        .set('Authorization', 'Bearer nije.pravi.token')
        .send({ profile: { ageGroup: 'PREKO_60', repairExperience: 'POCETNIK', techLiteracy: 'NISKA' }, messages: [] })
        .expect(401);
    } finally {
      delete process.env.SUPABASE_URL;
    }
  });

  afterEach(async () => {
    await app.close();
  });
});
