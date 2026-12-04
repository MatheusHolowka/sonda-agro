import { Module } from '@nestjs/common';
import { AiRadarService } from './ai-radar.service.js';
import { ProbeService } from './probe.service.js';
import { RadarController } from './radar.controller.js';
import { RadarStorageService } from './radar-storage.service.js';
import { RadarService } from './radar.service.js';

@Module({
  controllers: [RadarController],
  providers: [ProbeService, AiRadarService, RadarStorageService, RadarService],
  exports: [RadarService, RadarStorageService, AiRadarService],
})
export class RadarModule {}
