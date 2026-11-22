import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { SendDemoMessageDto } from './dto/send-demo-message.dto.js';
import { ServiceBusService } from './service-bus.service.js';

@Controller('service-bus')
export class ServiceBusController {
  constructor(private readonly serviceBusService: ServiceBusService) {}

  @Post('messages')
  @HttpCode(HttpStatus.ACCEPTED)
  sendDemoMessage(@Body() dto: SendDemoMessageDto) {
    return this.serviceBusService.sendDemoMessage(dto.message);
  }
}
