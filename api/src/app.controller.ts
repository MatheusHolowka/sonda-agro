import { Controller, Get, Optional } from '@nestjs/common';
import { AppService } from './app.service.js';
import { AiRadarService } from './radar/ai-radar.service.js';
import { RadarStorageService } from './radar/radar-storage.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Optional() private readonly storage?: RadarStorageService,
    @Optional() private readonly aiRadar?: AiRadarService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth() {
    return {
      ok: true,
      service: 'sonda-agro',
      storage: this.storage?.getStorageMode() ?? 'json',
      aiEnabled: this.aiRadar?.isEnabled() ?? false,
      timestamp: new Date().toISOString(),
    };
  }
}
