import { Module } from '@nestjs/common';
import { loadKnowledge } from './knowledge.loader.js';
import { KNOWLEDGE_ENTRIES, KnowledgeService } from './knowledge.service.js';

@Module({
  providers: [{ provide: KNOWLEDGE_ENTRIES, useFactory: () => loadKnowledge() }, KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}
