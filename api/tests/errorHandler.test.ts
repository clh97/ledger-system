import { MongooseError } from 'mongoose';
import { createAppError, errorHandler } from '../src/middleware/errorHandler';

function createResponse() {
  const response = {
    status: jest.fn(),
    json: jest.fn(),
  };
  response.status.mockReturnValue(response);
  return response;
}

describe('errorHandler', () => {
  it('maps duplicate Mongo key failures to 409 consistently', () => {
    const error = Object.assign(new Error('duplicate'), {
      name: 'MongoServerError',
      code: 11000,
      keyPattern: { month: 1, category: 1 },
    });
    const response = createResponse();

    errorHandler(error, {} as any, response as any, jest.fn());

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      error: expect.objectContaining({
        code: 'DUPLICATE_ENTRY',
        timestamp: expect.any(String),
      }),
    }));
  });

  it('maps other Mongoose database failures to 500 consistently', () => {
    const error = new MongooseError('database unavailable');
    const response = createResponse();

    errorHandler(error, {} as any, response as any, jest.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      error: expect.objectContaining({ code: 'DATABASE_ERROR' }),
    }));
  });

  it('maps application and provider status codes unchanged', () => {
    const error = createAppError(
      'LLM_PROVIDER_ERROR',
      'provider failed',
      502,
      'rate limited'
    );
    const response = createResponse();

    errorHandler(error, {} as any, response as any, jest.fn());

    expect(response.status).toHaveBeenCalledWith(502);
  });
});
