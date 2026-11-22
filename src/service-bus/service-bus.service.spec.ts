import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServiceBusService } from './service-bus.service.js';

describe('ServiceBusService', () => {
  it('does not claim to send when Service Bus is disabled', async () => {
    const service = new ServiceBusService(
      new ConfigService({ SERVICE_BUS_ENABLED: 'false' }),
    );
    await service.onModuleInit();

    await expect(service.sendDemoMessage('hello')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('requires a connection string when Service Bus is enabled', async () => {
    const service = new ServiceBusService(
      new ConfigService({ SERVICE_BUS_ENABLED: 'true' }),
    );

    await expect(service.onModuleInit()).rejects.toThrow(
      'SERVICE_BUS_CONNECTION_STRING is required',
    );
  });
});
