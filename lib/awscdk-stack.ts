import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
// import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as s3 from 'aws-cdk-lib/aws-s3'
// import { Vpc } from 'aws-cdk-lib/aws-ec2';
import * as ec2 from 'aws-cdk-lib/aws-ec2'

import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import * as lambda  from 'aws-cdk-lib/aws-lambda';
export class AwscdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    //vpc
    const vpc = new ec2.Vpc(this,'myvpc',{
      maxAzs:1
    })

    // s3 bucket
    const bucket = new s3.Bucket(this,'mybucketcdk',{
      versioned: true,
      
      // Deletes bucket when stack destroyed.
      removalPolicy: cdk.RemovalPolicy.DESTROY,

      // Deletes all files automatically. Testing only.
      autoDeleteObjects:true
    });

    //dynamodb
    const table = new dynamodb.Table(this,'nydynamo',{
      
      partitionKey:{
        name:'id',
        type: dynamodb.AttributeType.STRING
      },
      billingMode:dynamodb.BillingMode.PAY_PER_REQUEST,

      removalPolicy:cdk.RemovalPolicy.DESTROY
    })

    //lambda function
    const mylambda = new lambda.Function(this,'myLambda',{
            runtime: lambda.Runtime.NODEJS_20_X,
            handler:'index.handler',
            code:lambda.Code.fromAsset('Lambda'),


            environment:{
              TABLE_NAME:table.tableName,
              BUCKET_NAME:bucket.bucketName
            }

            
    })
    //EC2 security group
    const securityGroup = new ec2.SecurityGroup(this,'MySecurityGroup',{
      vpc,
      allowAllOutbound:true
    })

    securityGroup.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(22),
      'Allow SSH Access'
    );

    //EC2 Instance
    const instance = new ec2.Instance(this,'myec2instance',{
      vpc,

      instanceType:ec2.InstanceType.of(
        ec2.InstanceClass.T3,
        ec2.InstanceSize.MICRO
      ),
      machineImage:ec2.MachineImage.latestAmazonLinux2(),
      securityGroup
    })

    //Permissions
    bucket.grantReadWrite(mylambda);
    table.grantReadWriteData(mylambda);
    bucket.grantReadWrite(instance.role)
    table.grantReadWriteData(instance.role)


    //output
    new cdk.CfnOutput(this, 'BucketName', {
      value: bucket.bucketName
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: table.tableName
    });

    new cdk.CfnOutput(this, 'LambdaName', {
      value: mylambda.functionName
    });

  }
}
