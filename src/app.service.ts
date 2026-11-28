import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    // Print plain string
    console.log('Hello from NestJS AppService!');
    return 'Hello World!';
  }
}
