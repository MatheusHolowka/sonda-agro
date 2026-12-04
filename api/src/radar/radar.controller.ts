import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RadarService } from './radar.service.js';
import type {
  CreateSignalInput,
  SignalFilters,
  UpdateSignalInput,
} from './radar.types.js';

@Controller('radar')
export class RadarController {
  constructor(private readonly radarService: RadarService) {}

  @Get('overview')
  getOverview() {
    return this.radarService.getOverview();
  }

  @Get('competitors')
  getCompetitors() {
    return this.radarService.getCompetitors();
  }

  @Get('controlsoft-catalog')
  getControlsoftCatalog() {
    return this.radarService.getControlsoftCatalog();
  }

  @Get('items')
  listItems(
    @Query('competitor') competitor?: string,
    @Query('segment') segment?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('parity') parity?: string,
    @Query('onlyTools') onlyTools?: string,
    @Query('starredOnly') starredOnly?: string,
    @Query('q') q?: string,
    @Query('sort') sort?: 'recent' | 'impact' | 'relevance',
  ) {
    const filters: SignalFilters = {
      competitor,
      segment,
      category,
      status,
      parity,
      onlyTools: onlyTools === 'true' || onlyTools === '1',
      starredOnly: starredOnly === 'true' || starredOnly === '1',
      q,
      sort,
    };
    return this.radarService.listSignals(filters);
  }

  @Get('items/:id')
  getItem(@Param('id') id: string) {
    return this.radarService.getSignal(id);
  }

  @Post('items')
  createItem(@Body() body: CreateSignalInput) {
    return this.radarService.createManualSignal(body);
  }

  @Patch('items/:id')
  updateItem(@Param('id') id: string, @Body() body: UpdateSignalInput) {
    return this.radarService.updateSignal(id, body);
  }

  @Delete('items/:id')
  deleteItem(@Param('id') id: string) {
    return this.radarService.deleteSignal(id);
  }

  @Post('probe')
  runProbe(@Body() body?: { competitorId?: string; useAi?: boolean }) {
    return this.radarService.runProbe(body?.competitorId, body?.useAi);
  }

  @Post('ai-curate')
  curateWithAi(@Body() body?: { reevaluateAll?: boolean }) {
    return this.radarService.curateWithAi(Boolean(body?.reevaluateAll));
  }

  @Post('items/:id/analyze')
  analyzeItem(@Param('id') id: string) {
    return this.radarService.analyzeSignalWithAi(id);
  }

  @Get('runs')
  getRuns() {
    return this.radarService.getRuns();
  }

  @Get('export')
  @Header('Content-Disposition', 'attachment; filename="sonda-agro-briefing.md"')
  async exportBriefing(
    @Query('format') format?: string,
    @Query('competitor') competitor?: string,
    @Query('segment') segment?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('onlyTools') onlyTools?: string,
    @Query('starredOnly') starredOnly?: string,
    @Query('q') q?: string,
  ) {
    const fmt = format === 'csv' ? 'csv' : 'md';
    return this.radarService.exportBriefing(
      {
        competitor,
        segment,
        category,
        status,
        onlyTools: onlyTools === 'true' || onlyTools === '1',
        starredOnly: starredOnly === 'true' || starredOnly === '1',
        q,
      },
      fmt,
    );
  }
}
