#!/usr/bin/env bash
# Run the migrate job on $IMAGE and wait for it to finish (ADR-0016).
# Needs: JOB, RG, IMAGE, and a signed-in az. Exits non-zero unless the
# execution Succeeded; the caller bounds the total wait (timeout-minutes).
set -euo pipefail

budget_minutes=${1:?Pass the workflow step timeout in minutes}
replica_seconds=$(az containerapp job show -n "$JOB" -g "$RG" \
  --query properties.configuration.replicaTimeout -o tsv)
if [[ ! "$replica_seconds" =~ ^[1-9][0-9]*$ ]] || (( replica_seconds + 300 > budget_minutes * 60 )); then
  echo "::error::Migration step must allow the replica timeout plus five minutes for startup and polling."
  exit 1
fi

pending=$(az containerapp job execution list -n "$JOB" -g "$RG" \
  --query "[?properties.status!='Succeeded' && properties.status!='Failed' && properties.status!='Stopped'].name" -o tsv)
if [ -n "$pending" ]; then
  echo "::error::Previous migration executions have not reached a terminal state. Check Azure before retrying."
  printf '%s\n' "$pending"
  exit 1
fi

# Same image, the job's own command (the migrator). If this fails, no
# revision is created and the old code keeps serving.
az containerapp job update -n "$JOB" -g "$RG" --image "$IMAGE" -o none
run=$(az containerapp job start -n "$JOB" -g "$RG" --query name -o tsv)
echo "Execution: $run"

while status=$(az containerapp job execution show -n "$JOB" -g "$RG" \
        --job-execution-name "$run" --query properties.status -o tsv)
      [ "$status" = Running ] || [ "$status" = Processing ]; do
  sleep 10
done

if [ "$status" != Succeeded ]; then
  echo "::error::Migration $run ended $status; nothing was deployed. Logs: az containerapp job logs show -n $JOB -g $RG --execution $run --container $JOB"
  exit 1
fi
