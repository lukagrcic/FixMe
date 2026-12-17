import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { ChatRequestSchema, type ChatRequest } from '@fixme/shared';
import { AuthGuard } from '../auth/auth.guard.js';
import { ChatService } from './chat.service.js';

@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(@Inject(ChatService) private readonly chat: ChatService) {}

  /** Slobodan chat: klijent šalje profil i celu istoriju, dobija strukturisan odgovor. */
  @Post()
  @HttpCode(200)
  reply(@Body({ schema: ChatRequestSchema }) body: ChatRequest) {
    return this.chat.reply(body);
  }
}
