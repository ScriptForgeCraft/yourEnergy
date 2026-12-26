import { ApiError } from './http.js';
import { isWithinArmeniaServiceArea } from '../../src/domain/service-area.js';

export { isWithinArmeniaServiceArea };

export const assertArmeniaServiceArea = (coordinates) => {
  if (!isWithinArmeniaServiceArea(coordinates)) {
    throw new ApiError('OUTSIDE_SERVICE_AREA');
  }
};
