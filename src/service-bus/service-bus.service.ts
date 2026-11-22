import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import {
  ServiceBusClient,
  type ServiceBusReceiver,
  type ServiceBusSender,
} from '@azure/service-bus';

@Injectable()
export class ServiceBusService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ServiceBusService.name);
  private readonly enabled: boolean;
  private client?: ServiceBusClient;
  private sender?: ServiceBusSender;
  private receiver?: ServiceBusReceiver;
  private subscription?: { close(): Promise<void> };

  constructor(private readonly configService: ConfigService) {
    const enabled = this.configService.get<string>(
      'SERVICE_BUS_ENABLED',
      'false',
    );
    if (enabled !== 'true' && enabled !== 'false') {
      throw new Error('SERVICE_BUS_ENABLED must be either "true" or "false"');
    }
    this.enabled = enabled === 'true';
  }

  async onModuleInit(): Promise<void> {
    if (!this.enabled) {
      this.logger.log(
        'Azure Service Bus demo is disabled; set SERVICE_BUS_ENABLED=true to enable it',
      );
      return;
    }

    const connectionString = this.configService.get<string>(
      'SERVICE_BUS_CONNECTION_STRING',
    );
    const queueName = this.configService.get<string>('SERVICE_BUS_QUEUE_NAME');
    if (!connectionString) {
      throw new Error(
        'SERVICE_BUS_CONNECTION_STRING is required when Service Bus is enabled',
      );
    }
    if (!queueName) {
      throw new Error(
        'SERVICE_BUS_QUEUE_NAME is required when Service Bus is enabled',
      );
    }

    this.client = new ServiceBusClient(connectionString);
    this.sender = this.client.createSender(queueName);
    this.receiver = this.client.createReceiver(queueName);

    const receiver = this.receiver;
    this.subscription = receiver.subscribe(
      {
        processMessage: async (message) => {
          const body = message.body;
          if (
            typeof body !== 'object' ||
            body === null ||
            !('text' in body) ||
            typeof body.text !== 'string'
          ) {
            await receiver.deadLetterMessage(message, {
              deadLetterReason: 'InvalidDemoMessage',
              deadLetterErrorDescription:
                'Expected a message body with a string "text" field',
            });
            this.logger.warn(
              `Dead-lettered invalid message ${String(message.messageId)}`,
            );
            return;
          }

          this.logger.log(
            `Received demo message ${String(message.messageId)}: ${body.text}`,
          );
          await receiver.completeMessage(message);
        },
        processError: async (args) => {
          this.logger.error(args.error.message, args.error.stack);
        },
      },
      { autoCompleteMessages: false },
    );

    this.logger.log(`Listening to Service Bus queue "${queueName}"`);
  }

  async sendDemoMessage(message: string): Promise<{ messageId: string }> {
    if (!this.sender) {
      throw new ServiceUnavailableException(
        'Azure Service Bus is disabled or not configured',
      );
    }

    const messageId = randomUUID();
    await this.sender.sendMessages({
      body: { text: message },
      contentType: 'application/json',
      messageId,
    });

    return { messageId };
  }

  async onModuleDestroy(): Promise<void> {
    await this.subscription?.close();
    await this.client?.close();
  }
}
