import { customersCreate } from "@polar-sh/sdk/funcs/customersCreate.js";
import { customersGetExternal } from "@polar-sh/sdk/funcs/customersGetExternal.js";
import { ResourceNotFound } from "@polar-sh/sdk/models/errors/resourcenotfound.js";

import { components } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { polar } from "./polar";

export async function connectCustomer(
  ctx: ActionCtx,
  userId: string,
  email: string,
) {
  if (await polar.getCustomerByUserId(ctx, userId)) return;

  // Keep the billing account tied to the Better Auth ID even if the email changes.
  const found = await customersGetExternal(polar.polar, { externalId: userId });
  let customer;
  if (found.ok) {
    customer = found.value;
  } else {
    if (!(found.error instanceof ResourceNotFound)) throw found.error;
    const created = await customersCreate(polar.polar, {
      email,
      externalId: userId,
    });
    if (created.ok) {
      customer = created.value;
    } else {
      // Another checkout may have created the same customer in the meantime.
      const retried = await customersGetExternal(polar.polar, {
        externalId: userId,
      });
      if (!retried.ok) throw created.error;
      customer = retried.value;
    }
  }

  await ctx.runMutation(components.polar.lib.insertCustomer, {
    id: customer.id,
    userId,
  });
}
