import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpException,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  UnauthorizedException,
  UnprocessableEntityException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FormFieldsCheckDTO, FormFieldValidationDTO, FormSchemaDTO } from '#app/modules/form-submissions/types/dto';
import { ApiBody, ApiHeader, ApiParam, ApiResponse, ApiTags, ApiOperation } from '@nestjs/swagger';
import { FORM_PROVIDER_KEY } from '#app/modules/form-submissions/keys';
import type { BaseFormProviderService } from '#app/services/form-provider/exports';
import { FormValidationService } from '#app/services/form-validation/FormValidationService';
import {
  FileMaxSizeError,
  FormFieldNotFoundError,
  FormValidationError,
  MissingFormComponentError,
  UnsupportedFileTypeError,
  UnsupportedSizeDefinition,
  UnknownFieldsError,
} from '#app/services/form-validation/types';
import { FormNotFoundError, InvalidTokenError } from '#app/services/form-provider/types';
import type { FileMetadata, FormSchema } from '#app/types/forms';
import { FormSubmission } from '#app/types/forms';
import { RequestLoggerService } from '#app/services/request-logger/exports';
import { FORMS_STORAGE } from '#app/services/form-provider/mocked-forms-storage';
import { findComponents, isFileComponent } from '#app/modules/form-submissions/utils';
import { collectDocumentReferences } from './document-references';
import type { DocumentReference } from './document-references';
import { DataFactoryService } from '#app/services/data-factory/DataFactoryService';
import { InvalidCsvFileError } from '#app/services/data-factory/types/errors';
import { pick } from 'accept-language-parser';

const ACCESS_TOKEN_NAME = 'X-Access-Token';
const ACCEPT_LANGUAGE_NAME = 'Accept-Language';

const VALIDATION_ERROR_CODE = 'VALIDATION_ERROR';

@ApiHeader({
  name: 'X-B3-TraceId',
  required: false,
})
@ApiHeader({
  name: 'X-B3-SpanId',
  required: false,
})
@ApiHeader({
  name: 'X-Request-Id',
  required: false,
})
@Controller('api/form-submissions')
@ApiTags('Form submission validation')
export class FormSubmissionsController {
  constructor(
    @Inject(FORM_PROVIDER_KEY) protected readonly _provider: BaseFormProviderService,
    protected readonly _validation: FormValidationService,
    protected readonly _logging: RequestLoggerService,
    protected readonly _dataFactoryService: DataFactoryService,
    protected readonly _configService: ConfigService,
  ) {}

  protected _getSchema(accessToken: string, formKey: string): Promise<FormSchema> {
    if (!accessToken) {
      throw new UnauthorizedException(); // TODO: i18n
    }

    return this._provider.getForm(accessToken, formKey).catch((err) => {
      if (err instanceof InvalidTokenError) {
        this._logging.logger.error(`Wrong access token!`, {
          responseCode: 401,
        });
        throw new UnauthorizedException({
          traceId: this._logging.traceId,
          message: 'Wrong access token!', // TODO: i18n
        });
      }
      if (err instanceof FormNotFoundError) {
        this._logging.logger.error(`Schema [${formKey}] is not found!`, {
          responseCode: 404,
        });
        throw new NotFoundException({
          traceId: this._logging.traceId,
          message: 'Form is not found!', // TODO: i18n
        });
      }
      this._logging.logger.error(err?.message ?? 'Unknown error', {
        responseCode: 500,
      });
      throw new InternalServerErrorException({
        traceId: this._logging.traceId,
        message: 'Unknown error while getting the form', // TODO: i18n
      });
    });
  }

  @ApiOperation({
    summary: 'Validate form data against scheme',
    description:
      '### Endpoint purpose:\n This endpoint allows you to validate form data against a specified UI-form scheme. It accepts the form key in the URL, user authentication, and the form schema in the request body.\n' +
      '### Validation:\n This endpoint requires a valid _formKey_ in the URL, which is the unique identifier of the UI-form scheme. If the provided form key does not exist, a _404 Not Found_ status code is returned. The endpoint also validates the form data against the specified UI-form scheme. Validation includes checking for required fields and the overall structure of the submitted data. In case of validation errors, the endpoint returns _422 Unprocessable Entity_. The response body includes details about the errors found during validation.',
  })
  @ApiHeader({
    name: ACCESS_TOKEN_NAME,
    description: 'Token used for endpoint security',
    required: true,
  })
  @ApiHeader({
    name: ACCEPT_LANGUAGE_NAME,
    description: 'User preferred language',
  })
  @ApiParam({
    name: 'formKey',
    description: 'Unique identifier of UI-form scheme',
    examples: Object.fromEntries([...FORMS_STORAGE.keys()].map((key) => [key, { value: key }])),
  })
  @ApiResponse({
    status: 200,
    description: 'OK',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request',
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication error (X-Access-Token missing)',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        message: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Form scheme not found',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        message: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 422,
    description: 'Failed form data validation against UI-form scheme',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        code: {
          type: 'string',
          example: VALIDATION_ERROR_CODE,
        },
        details: {
          type: 'object',
          properties: {
            errors: {
              type: 'array',
              items: {
                properties: {
                  value: {
                    type: 'string',
                    example: '"null"',
                  },
                  field: {
                    type: 'string',
                    example: 'entities',
                  },
                  message: {
                    type: 'string',
                    example: 'must not be null',
                  },
                },
              },
              example: [
                {
                  value: 'null',
                  field: 'entities',
                  message: 'must not be null',
                },
              ],
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        message: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({ status: 503, description: 'Validation capacity exhausted; retry later' })
  @Post(':formKey/validate')
  @HttpCode(200)
  public async validate(
    @Headers(ACCESS_TOKEN_NAME) accessToken: string,
    @Headers(ACCEPT_LANGUAGE_NAME) acceptLanguage: string,
    @Param('formKey') formKey: string,
    @Body() body: FormSchemaDTO,
  ): Promise<{
    data: FormSubmission['data'];
    documentReferences: DocumentReference[];
  }> {
    this._logging.logger.info(`Loading schema [${formKey}]`);
    this._logging.logger.info(`Received data keys: ${Object.keys(body.data || {}).join(', ')}`);
    const schema = await this._getSchema(accessToken, formKey);

    const supportedLanguages = this._configService.get('SUPPORTED_LANGUAGES') as string;
    const language = pick(supportedLanguages.split(','), acceptLanguage);

    try {
      this._logging.logger.info(`Validating against schema [${formKey}]`);
      const data = await this._validation.validate(schema, body, language);
      let documentReferences;
      try {
        documentReferences = collectDocumentReferences(schema.components, body.data ?? {});
      } catch (error) {
        const message = (error as Error).message;
        throw new UnprocessableEntityException({
          code: VALIDATION_ERROR_CODE,
          message,
          details: { errors: [{ message }] },
        });
      }

      this._logging.logger.info(
        `Submission data for schema [${formKey}] is valid. ${Object.keys(data).length} fields`,
        {
          responseCode: 200,
        }
      );

      const fileComponents = findComponents(
        schema.components,
        (component) => !!(isFileComponent(component.type) && component.resourceValidation && !component.hidden),
      );

      const { processInstanceId, data: bodyFormData } = body;

      if (fileComponents && processInstanceId) {
        const results = fileComponents?.map(async (component) => {
          const bodyData = (bodyFormData[component.key] as unknown as FileMetadata[])[0];
          return await this._dataFactoryService.validationCsvFile({
            processInstanceId,
            accessToken,
            entity: component.resourceValidation as string,
            body: {
              id: bodyData.id,
              checksum: bodyData.checksum,
            },
          });
        });

        await Promise.all(results);
      }

      return {
        data,
        documentReferences,
      };
    } catch (err) {
      if (err instanceof ServiceUnavailableException) {
        throw err;
      }
      if (err instanceof UnprocessableEntityException) {
        throw err;
      }
      if (err instanceof UnknownFieldsError) {
        this._logging.logger.error(
          `Unknown fields detected in [${formKey}]: ${err.fields.join(', ')}.`,
          {
            responseCode: 422,
            fields: err.fields,
          },
        );
        throw new HttpException(
          {
            traceId: this._logging.traceId,
            code: VALIDATION_ERROR_CODE,
            details: {
              errors: err.fields.map((field) => ({
                field,
                message: 'Unknown field in form submission',
              })),
            },
          },
          422,
        );
      }

      if (err instanceof InvalidCsvFileError) {
        this._logging.logger.error(`csv file is invalid`, {
          responseCode: 422,
        });

        throw new HttpException(JSON.parse(err.message), 422);
      }

      if (err instanceof FormValidationError) {
        this._logging.logger.error(`Submission for schema [${formKey}] is invalid!`, {
          responseCode: 422,
        });
        throw new HttpException(
          {
            traceId: this._logging.traceId,
            code: VALIDATION_ERROR_CODE,
            details: {
              errors: err.details.map((item) => ({
                value: JSON.stringify(item.context.value),
                field: item.context.key,
                message: item.message,
              })),
            },
          },
          422,
        );
      }

      this._logging.logger.error(`Unknown error while validating schema [${formKey}]`, {
        responseCode: 500,
      });
      throw new InternalServerErrorException({
        traceId: this._logging.traceId,
        message: 'Unknown validation error', // TODO: i18n
      });
    }
  }

  @ApiOperation({
    summary: 'Validate form file field value',
    description:
      '### Endpoint purpose:\n This endpoint allows to validate a specific file field against a UI form schema.\n' +
      '### Validation:\n This endpoint provides validation of file field by size, content type and validation for existance in form scheme.',
  })
  @ApiHeader({
    name: ACCESS_TOKEN_NAME,
    description: 'Token used for endpoint security',
    required: true,
  })
  @ApiParam({
    name: 'formKey',
    description: 'Unique identifier of UI-form scheme',
    examples: Object.fromEntries([...FORMS_STORAGE.keys()].map((key) => [key, { value: key }])),
  })
  @ApiParam({
    name: 'fieldKey',
    description: 'Unique identifier of field within UI-form',
  })
  @ApiBody({
    type: () => FormFieldValidationDTO,
  })
  @ApiResponse({
    status: 200,
    description: 'OK with return result',
    schema: {
      properties: {
        isValid: {
          type: 'boolean',
          example: true,
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request',
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication error (X-Access-Token missing)',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        message: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Form scheme not found by provided {form-key}',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        message: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 422,
    description: 'Failed form data validation against UI-form scheme',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        code: {
          type: 'string',
          example: VALIDATION_ERROR_CODE,
        },
        details: {
          type: 'object',
          properties: {
            errors: {
              type: 'array',
              items: {
                properties: {
                  field: {
                    type: 'string',
                    example: 'entities',
                  },
                  message: {
                    type: 'string',
                    example: 'must not be null',
                  },
                },
              },
              example: [
                {
                  field: 'entities',
                  message: 'must not be null',
                },
              ],
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        message: {
          type: 'string',
        },
      },
    },
  })
  @ApiResponse({
    status: 501,
    description: 'Not Implemented',
  })
  @Post(':formKey/fields/:fieldKey/validate')
  @HttpCode(200)
  public async validateField(
    @Headers(ACCESS_TOKEN_NAME) accessToken: string,
    @Param('formKey') formKey: string,
    @Param('fieldKey') fieldKey: string,
    @Body() body: FormFieldValidationDTO,
  ): Promise<{ isValid: boolean; message?: string }> {
    this._logging.logger.info(`Loading schema [${formKey}]`);
    const schema = await this._getSchema(accessToken, formKey);

    try {
      const result = this._validation.validateFileMeta(schema, fieldKey, body);
      if (result) {
        this._logging.logger.info(`File meta validation (schema [${formKey}])`, {
          responseCode: 200,
        });
        return {
          isValid: true,
        };
      } else {
        this._logging.logger.error(`Unknown error while validating schema [${formKey}]`, {
          responseCode: 500,
        });
        throw new InternalServerErrorException({
          traceId: this._logging.traceId,
          message: 'Unknown error while validating the form', // TODO: i18n
        });
      }
    } catch (err) {
      if (err instanceof FormFieldNotFoundError) {
        this._logging.logger.error(`Field [${fieldKey}] is not found in the schema [${formKey}]`, {
          responseCode: 404,
        });
        throw new NotFoundException({
          traceId: this._logging.traceId,
          message: err.message,
        });
      }
      if (
        err instanceof UnsupportedFileTypeError ||
        err instanceof UnsupportedSizeDefinition ||
        err instanceof FileMaxSizeError ||
        err instanceof MissingFormComponentError
      ) {
        this._logging.logger.error(`Field [${fieldKey}] submission data is not valid for the schema [${formKey}]`, {
          responseCode: 422,
        });
        throw new HttpException(
          {
            traceId: this._logging.traceId,
            code: VALIDATION_ERROR_CODE,
            details: {
              errors: [
                {
                  field: fieldKey,
                  message: err.message,
                },
              ],
            },
          },
          422,
        );
      }
      this._logging.logger.error(
        `Unknown error while validating the field [${fieldKey}] submission data against the schema [${formKey}]`,
        {
          responseCode: 500,
        },
      );
      throw new InternalServerErrorException({
        traceId: this._logging.traceId,
        message: 'Unknown error while validating the form', // TODO: i18n
      });
    }
  }

  @ApiOperation({
    summary: 'Check form fields for existance',
    description:
      '### Endpoint purpose:\n This endpoint allows to check list of form firlds for existance.\n' +
      '### Validation:\n Endpoint retrieves form scheme by _formKey_ and checks for existance provided fields in request body, returns _422_ status code if no such fields.',
  })
  @ApiHeader({
    name: ACCESS_TOKEN_NAME,
    description: 'Token used for endpoint security',
    required: true,
  })
  @ApiParam({
    name: 'formKey',
    description: 'Unique identifier of UI-form scheme',
    examples: Object.fromEntries([...FORMS_STORAGE.keys()].map((key) => [key, { value: key }])),
  })
  @ApiBody({
    type: () => FormFieldsCheckDTO,
  })
  @ApiResponse({
    status: 200,
    description: 'OK with reurn result',
    schema: {
      properties: {
        code: {
          type: 'number',
          example: 200,
        },
        fields: {
          type: 'object',
          example: {
            name: true,
            email: true,
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 422,
    description: 'Failed form data validation against UI-form scheme',
    schema: {
      properties: {
        traceId: {
          type: 'string',
          example: '6bf6c1c1d713ec2f',
        },
        code: {
          type: 'string',
          example: VALIDATION_ERROR_CODE,
        },
        details: {
          type: 'object',
          properties: {
            errors: {
              type: 'array',
              items: {
                properties: {
                  field: {
                    type: 'string',
                    example: 'entities',
                  },
                  message: {
                    type: 'string',
                    example: 'must not be null',
                  },
                },
              },
              example: [
                {
                  field: 'entities',
                  message: 'must not be null',
                },
              ],
            },
          },
        },
      },
    },
  })
  @Post(':formKey/fields/check')
  @HttpCode(200)
  public async checkFields(
    @Headers(ACCESS_TOKEN_NAME) accessToken: string,
    @Param('formKey') formKey: string,
    @Body() body: FormFieldsCheckDTO,
  ): Promise<{
    code?: number;
    fields: Record<string, boolean>;
    message?: string;
  }> {
    this._logging.logger.info(`Loading schema [${formKey}]`);
    const schema = await this._getSchema(accessToken, formKey);

    const checkedFields = this._validation.checkFieldsExistence(schema, body.fields ?? []);
    const badFields: string[] = [];

    checkedFields.forEach((value, field) => {
      if (!value) {
        badFields.push(field);
      }
    });
    if (badFields.length) {
      this._logging.logger.error(`Task form does not have fields with names: ${badFields.join(', ')}`, {
        responseCode: 422,
      });
      throw new HttpException(
        {
          traceId: this._logging.traceId,
          code: VALIDATION_ERROR_CODE,
          message: `Task form does not have fields with names: ${badFields.join(', ')}`,
          details: {
            errors: [...checkedFields.entries()]
              .filter(([, isExisting]) => !isExisting)
              .map(([field]) => ({ field, message: `Field "${field}" does not exist!` })),
          },
        },
        422,
      );
    } else {
      this._logging.logger.info(`Requested fields exist`, {
        responseCode: 200,
      });
      return {
        code: 200,
        fields: Object.fromEntries(checkedFields),
      };
    }
  }
}
