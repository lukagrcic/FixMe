import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('FixMe API (e2e, mock AI)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    process.env.AI_MOCK = 'true';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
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

  afterEach(async () => {
    await app.close();
  });
});
