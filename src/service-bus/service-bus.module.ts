import { Module } from '@nestjs/common';
import { ServiceBusController } from './service-bus.controller.js';
import { ServiceBusService } from './service-bus.service.js';

@Module({
  controllers: [ServiceBusController],
  providers: [ServiceBusService],
})
export class ServiceBusModule {}
