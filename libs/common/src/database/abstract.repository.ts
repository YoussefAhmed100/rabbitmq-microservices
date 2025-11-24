import {
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  FilterQuery,
  Model,
  Types,
  UpdateQuery,
  SaveOptions,
  Connection,
  ClientSession,
  FlattenMaps,
  HydratedDocument,
} from 'mongoose';
import { AbstractDocument } from './abstract.schema';

export abstract class AbstractRepository<
  TDocument extends AbstractDocument,
> {
  protected abstract readonly logger: Logger;

  constructor(
    protected readonly model: Model<TDocument>,
    private readonly connection: Connection,
  ) {}

  async create(
    document: Omit<TDocument, '_id'>,
    options?: SaveOptions,
  ): Promise<HydratedDocument<TDocument>> {
    const createdDocument = new this.model(document);
    return createdDocument.save(options);
  }

  async findOne(
    filterQuery: FilterQuery<TDocument>,
  ): Promise<FlattenMaps<TDocument> & { _id: Types.ObjectId }> {
    const document = await this.model.findOne(filterQuery).lean();

    if (!document) {
      this.logger.warn('Document not found', filterQuery);
      throw new NotFoundException('Document not found.');
    }

    return document as any;
  }

  async findOneAndUpdate(
    filterQuery: FilterQuery<TDocument>,
    update: UpdateQuery<TDocument>,
  ): Promise<FlattenMaps<TDocument> & { _id: Types.ObjectId }> {
    const document = await this.model.findOneAndUpdate(filterQuery, update, {
      lean: true,
      returnDocument: 'after',
    });

    if (!document) {
      this.logger.warn('Document not found', filterQuery);
      throw new NotFoundException('Document not found.');
    }

    return document as any;
  }

  async upsert(
    filterQuery: FilterQuery<TDocument>,
    document: Partial<TDocument>,
  ): Promise<FlattenMaps<TDocument> & { _id: Types.ObjectId }> {
    return this.model.findOneAndUpdate(filterQuery, document, {
      lean: true,
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }) as any;
  }

  async find(
    filterQuery: FilterQuery<TDocument>,
  ): Promise<(FlattenMaps<TDocument> & { _id: Types.ObjectId })[]> {
    return this.model.find(filterQuery).lean() as any;
  }

  async startTransaction(): Promise<ClientSession> {
    const session = await this.connection.startSession();
    session.startTransaction();
    return session;
  }
}
