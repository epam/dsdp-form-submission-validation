import { EnvConfig } from '#app/types/env';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import i18next, { type i18n as I18n, type Resource } from 'i18next';
import * as fs from 'fs/promises';
import * as path from 'path';

const resourcesDirectory = path.join(__dirname, '..', '..', 'i18n');

@Injectable()
export class I18nService {
  public i18n: I18n;
  constructor(private readonly config: ConfigService<EnvConfig>) {}
  public async init() {
    const resources = await this.loadResources();
    return i18next.use({ type: '3rdParty', init: this.setInstance }).init({
      resources,
      lng: this.config.get('LANGUAGE') || 'en',
      defaultNS: 'formRenderer',
      keySeparator: '.',
      interpolation: {
        escapeValue: false,
      },
    });
  }

  private setInstance = (instance: I18n) => {
    this.i18n = instance;
  };

  private async loadResources() {
    const resources: Resource = {};
    const files = await fs.readdir(resourcesDirectory);

    for (const file of files) {
      if (path.extname(file) !== '.json') continue;
      const language = path.basename(file, '.json');
      const resourceData = await fs.readFile(path.join(resourcesDirectory, file), 'utf-8');
      resources[language] = JSON.parse(resourceData);
    }

    return resources;
  }
}
